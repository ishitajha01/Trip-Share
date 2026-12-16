"""HTTPS deployment settings. Required values are supplied by the operator."""
from .settings import *  # noqa: F403

DEBUG = False
ALLOWED_HOSTS = env.list('ALLOWED_HOSTS')  # noqa: F405
if not ALLOWED_HOSTS or '*' in ALLOWED_HOSTS:
    raise ValueError('Set ALLOWED_HOSTS to the public domain')
if len(SECRET_KEY) < 32:  # noqa: F405
    raise ValueError('Use a random SECRET_KEY of at least 32 characters')
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOWED_ORIGINS = env.list('CORS_ALLOWED_ORIGINS', default=[])  # noqa: F405
CSRF_TRUSTED_ORIGINS = env.list('CSRF_TRUSTED_ORIGINS', default=[])  # noqa: F405
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = False
STATIC_ROOT = BASE_DIR / 'staticfiles'  # noqa: F405
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
