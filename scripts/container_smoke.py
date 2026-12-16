"""Exercise the local Compose API using disposable test accounts."""
import json
import time
import urllib.error
import urllib.request
import uuid

BASE = 'http://127.0.0.1:8000'


def request(path, data=None, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    req = urllib.request.Request(BASE + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers=headers)
    with urllib.request.urlopen(req, timeout=10) as response:
        return json.load(response)


for _ in range(60):
    try:
        request('/api/trips/')
    except urllib.error.HTTPError as exc:
        if exc.code == 401:
            break
    except (OSError, urllib.error.URLError):
        pass
    time.sleep(2)
else:
    raise RuntimeError('API did not become ready')

name = f'ci_{uuid.uuid4().hex[:12]}'
password = 'River!Forest93'
email = f'{name}@example.com'
request('/api/auth/register/', {'username': name, 'email': email, 'password': password, 'confirm_password': password})
session = request('/api/auth/login/', {'email': email, 'password': password})
trip = request('/api/trips/', {'name': 'Container test', 'is_private': True}, session['access'])
assert trip['id'] and trip['invite_code']
print('Container registration, login and trip creation passed.')
