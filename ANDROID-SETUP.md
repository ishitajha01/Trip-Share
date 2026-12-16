# TripShare Android and local development

## Low memory Windows setup

The Android emulator and Gradle can exceed the available RAM on an 8 GB PC. The GitHub Actions workflow **Android emulator build** builds a standalone x86_64 APK without requiring Gradle or Metro on the PC. It is signed for testing and uses the separate app ID `com.tripshare.emulator`. Download the `tripshare-android-emulator` artifact from the workflow run and extract the APK. It connects to `http://10.0.2.2:8000` on the host. The emulator build permits HTTP only to that address.

Start the lightweight API from the repository root in PowerShell using Python 3.13

```powershell
python -m venv backend/.venv
./backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
./backend/.venv/Scripts/python.exe backend/manage.py migrate --settings=tripshare.portable_settings
$env:DJANGO_SETTINGS_MODULE = 'tripshare.portable_settings'
./backend/.venv/Scripts/python.exe -m daphne -b 127.0.0.1 -p 8000 tripshare.asgi:application
```

This uses a local SQLite database and an in-memory channel layer. Run one API process. Password reset links appear in the API console in this mode. Keep the terminal open while testing.

Start the installed emulator with reduced resources in another PowerShell window

```powershell
$sdk = "$env:LOCALAPPDATA/Android/Sdk"
& "$sdk/emulator/emulator.exe" -avd Pixel_9a -memory 1024 -cores 2 -gpu software -no-boot-anim -no-snapshot -no-audio -no-skin
```

When Android has booted, install the extracted APK using the full path to the file

```powershell
& "$sdk/platform-tools/adb.exe" devices
& "$sdk/platform-tools/adb.exe" install -r 'C:/path/to/app-release.apk'
& "$sdk/platform-tools/adb.exe" shell am start -n com.tripshare.emulator/.MainActivity
```

If the PC becomes unresponsive, close the emulator and use a physical Android device or run the API tests without it. A physical device needs a build configured with the host LAN address. Each Actions build can have a different debug signature. Android may require removing the previous emulator test app before installing a newer artifact. Removing it erases its local app data.

## Test the flows

1. Register an account, sign out, and log in again.
2. Create a trip in Trips and open its details. Copy its invite code.
3. Sign in as a second account on another device, join with the code, and open the trip map on both devices.
4. Tap **Share my location** on each device and grant foreground location access. Use the emulator location controls to simulate movement. Each member sees updates while the map screen is open. Stop sharing or leave the screen to stop sending coordinates.

Location messages are limited to authenticated members of active trips. Coordinates are broadcast to the trip and are not stored by the location service. The app requires an internet connection for map tiles. Background tracking is outside the current implementation.

## Docker development

Start the API, PostgreSQL, and Redis using Docker Desktop

```powershell
docker compose up --build
```

To also run Metro in a container for a native development build

```powershell
docker compose --profile mobile up --build
```

The native app still runs on Android. Build it with `npm ci` and `npx expo run:android` from `frontend` on a machine with Android SDK and JDK installed. The `mobile` profile serves Metro on port 8081. Docker and the emulator together use substantially more RAM. Set strong `SECRET_KEY` and `DB_PASSWORD` values in the root `.env` before exposing the service. Configure SMTP and `PASSWORD_RESET_LINK_BASE` for deployed password reset emails.

## Automated checks

```powershell
./backend/.venv/Scripts/python.exe backend/manage.py test users trips realtime --settings=tripshare.portable_settings
docker compose --profile mobile config --quiet
```

The tests cover registration, login, password reset, trip creation and joining, permissions, and location broadcasts between members. Android artifacts are for emulator testing. Use your own release signing and HTTPS for deployment.
