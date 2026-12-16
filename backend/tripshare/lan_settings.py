"""Temporary trusted-LAN phone testing. Never expose this service to the internet."""
import os
import secrets

# A fresh signing key invalidates LAN sessions when the server restarts.
os.environ.setdefault('SECRET_KEY', secrets.token_urlsafe(48))

from .portable_settings import *  # noqa: F403

DEBUG = False
SERVE_LAN_MEDIA = True
ALLOWED_HOSTS = ['localhost', '127.0.0.1', '10.0.2.2', *env.list('LAN_ALLOWED_HOSTS', default=[])]  # noqa: F405
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
