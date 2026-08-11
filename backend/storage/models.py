import uuid

from django.conf import settings
from django.db import models
from django.db.models.signals import post_delete
from django.dispatch import receiver


def user_upload_path(instance, filename):
    # Физическое имя на диске не совпадает с оригинальным — иначе повторная загрузка файла
    # с тем же именем перезаписала бы предыдущий. Оригинал остаётся в поле original_name.
    ext = filename.rsplit('.', 1)[-1] if '.' in filename else ''
    disk_name = f'{uuid.uuid4()}.{ext}' if ext else str(uuid.uuid4())
    return f'{instance.owner.storage_path}/{disk_name}'


class StoredFile(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='files')
    file = models.FileField(upload_to=user_upload_path)
    original_name = models.CharField(max_length=255)
    size = models.PositiveBigIntegerField()
    comment = models.CharField(max_length=255, blank=True)
    share_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    last_downloaded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-uploaded_at']

    def __str__(self):
        return self.original_name

    def save(self, *args, **kwargs):
        if not self.original_name:
            self.original_name = self.file.name
        if not self.size:
            self.size = self.file.size
        super().save(*args, **kwargs)


@receiver(post_delete, sender=StoredFile)
def delete_physical_file(sender, instance, **kwargs):
    # Ловит и прямое удаление файла, и каскадное (при удалении пользователя) —
    # без этого физический файл остаётся сиротой на диске.
    instance.file.delete(save=False)
