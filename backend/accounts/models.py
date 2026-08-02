from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    full_name = models.CharField(max_length=150, blank=True)

    @property
    def storage_dir(self):
        return f'user_{self.pk}'

    def __str__(self):
        return self.username
