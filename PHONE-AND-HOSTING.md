# Testing TripShare on Android phones

## Local Wi-Fi testing

1. Connect both Android phones and the PC to the same trusted Wi-Fi. Guest networks may block devices from communicating.
2. Find the PC’s Wi-Fi IPv4 address with `ipconfig`. The phone APK built by the **Android phone build** workflow uses the backend URL supplied at build time. For a changed address, run that workflow with the new URL and install its `tripshare-android-phone` artifact. The APK supports ARM64 Android phones.
3. From the repository root, start the LAN API in PowerShell. Replace the address with the PC’s Wi-Fi address.

```powershell
$env:DJANGO_SETTINGS_MODULE = 'tripshare.lan_settings'
$env:LAN_ALLOWED_HOSTS = '192.168.1.5'
./backend/.venv/Scripts/python.exe backend/manage.py migrate --noinput
./backend/.venv/Scripts/python.exe -m daphne -b 0.0.0.0 -p 8000 tripshare.asgi:application
```

Keep the terminal open. Stop any existing server on port 8000 first. This development server is for trusted LAN testing only. Windows Firewall must allow inbound TCP 8000 on the private network. Do not expose this port to the internet.

4. Install the phone APK from the workflow artifact. Android may ask you to allow installation from the app used to open the APK. Use separate accounts on each phone.
5. Create a trip, share its invite code, and join on the second phone. Open **Open Live Map** on both, tap **Share my location**, and grant location access. Sharing runs while the map is open. Map tiles need internet access.

If a newer APK has a different signing key, Android may require uninstalling the previous test build. This deletes that app’s local data.

## Hosting for remote use

The production Compose file runs Django, PostgreSQL, Redis and Caddy with HTTPS and WebSocket proxying. It needs a Linux server with Docker Compose, a domain pointing to the server, and inbound ports 80 and 443. Hosting and a domain may incur charges.

Copy `deploy/production.env.example` to `.env.production` on the server. Set the domain, unique random secret and database password, and working SMTP credentials. Keep this file private. Then run

```sh
docker compose --env-file .env.production -f compose.production.yaml up --build -d
docker compose --env-file .env.production -f compose.production.yaml logs -f api proxy
```

Build the phone APK with the HTTPS origin, for example `https://tripshare.example.com`, using **Android phone build**. Both phones then connect to the hosted service even when your PC is off. Configure backups for the PostgreSQL and media volumes. The HTTPS domain must be reachable before testing password reset emails.

The phone workflow accepts HTTPS origins and private IPv4 HTTP origins for LAN testing. A phone build is signed for testing. Configure a stable release signing key and distribution process before publishing publicly.
