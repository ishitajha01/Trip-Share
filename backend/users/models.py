from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    phone = models.CharField(max_length=15, blank=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    is_guest = models.BooleanField(default=False)
    preferences = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return self.username
