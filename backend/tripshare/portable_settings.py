"""Local development without Docker. Never use these defaults in deployment."""
import os

os.environ.setdefault('SECRET_KEY', 'tripshare-local-development-only')
os.environ.setdefault('DB_NAME', 'tripshare_db')
os.environ.setdefault('DB_USER', 'postgres')
os.environ.setdefault('DB_PASSWORD', 'postgres')
os.environ.setdefault('DB_HOST', 'localhost')
os.environ.setdefault('DB_PORT', '5432')
os.environ.setdefault('REDIS_URL', 'redis://localhost:6379/0')

from .settings import *  # noqa: F403

DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': BASE_DIR / 'db.sqlite3'}}
CHANNEL_LAYERS = {'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}}
