from urllib.parse import parse_qs, urlparse

from django.core import mail
from django.test import override_settings
from rest_framework.test import APITestCase


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class AuthenticationTests(APITestCase):
    def test_register_login_profile_and_password_reset(self):
        credentials = {'username': 'traveller', 'email': 'traveller@example.com',
                       'password': 'River!Forest93', 'confirm_password': 'River!Forest93'}
        response = self.client.post('/api/auth/register/', credentials, format='json')
        self.assertEqual(response.status_code, 201)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {response.data["access"]}')
        self.assertEqual(self.client.get('/api/profile/me/').status_code, 200)
        self.client.credentials()
        response = self.client.post('/api/auth/login/', {'email': credentials['email'], 'password': credentials['password']}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.post('/api/auth/login/', {'email': credentials['email'], 'password': 'wrong'}, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/auth/forgot-password/', {'email': credentials['email']}, format='json').status_code, 200)
        link = mail.outbox[0].body.split()[-1]
        token = parse_qs(urlparse(link).query)['token'][0]
        payload = {'token': token, 'new_password': 'Mountain!Trail84', 'confirm_password': 'Mountain!Trail84'}
        self.assertEqual(self.client.post('/api/auth/reset-password/', payload, format='json').status_code, 200)
        self.assertEqual(self.client.post('/api/auth/reset-password/', payload, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/auth/login/', {'email': credentials['email'], 'password': payload['new_password']}, format='json').status_code, 200)
