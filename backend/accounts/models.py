from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    full_name = models.CharField(max_length=150, blank=True)
    storage_path = models.CharField(max_length=255, blank=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.storage_path:
            self.storage_path = f'user_{self.pk}'
            super().save(update_fields=['storage_path'])

    def __str__(self):
        return self.username
