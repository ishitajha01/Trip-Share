# TripShare — Troubleshooting Guide

> Written by i4 — Backend Core & DevOps  
> Last updated: 23 June 2026

A running list of real problems encountered during development
and how to fix them.

---

## Backend Issues

### Django server won't start — "AUTH_USER_MODEL refers to model that has not been installed"

**Cause:** The users app is not in INSTALLED_APPS or the User model
is missing from users/models.py.  
**Fix:** Check backend/tripshare/settings.py and confirm this exists:
'users.apps.UsersConfig',

Also confirm backend/users/models.py has the User class defined.

---

### migrate fails — "password authentication failed for user postgres"

**Cause:** The DB_PASSWORD in your .env file doesn't match your
PostgreSQL password.  
**Fix:** Open backend/.env and update DB_PASSWORD to match the
password you set when installing PostgreSQL.

---

### Django channels error — "Channel layer is not configured"

**Cause:** Redis is not running.  
**Fix:** Open Task Manager → Services tab → look for Memurai.
If it is stopped, right click and start it.
If Memurai is not installed, download it from <https://memurai.com>

---

### **pycache** files showing as changes in git

**Cause:** These files were tracked before the gitignore rule was added.  
**Fix:** Already resolved as of 23 June 2026. If it happens again run:

git rm -r --cached backend/**/pycache

git add .

git commit -m "chore: remove pycache from tracking"

---

### "No such file or directory: manage.py"

**Cause:** You are running python manage.py from the wrong folder.  
**Fix:** Always run Django commands from inside the backend/ folder:

cd backend

python manage.py runserver

---

### Server starts but admin panel shows no models

**Cause:** Models are not registered in admin.py files.  
**Fix:** Open backend/users/admin.py and backend/trips/admin.py
and make sure models are registered. See admin.py files for reference.

---

## Frontend Issues

### Guest login fails — network error or wrong IP

**Cause:** The SERVER_URL in authService.js was hardcoded to someone else's WiFi IP address.  
**Fix:** Already resolved as of 23 June 2026. The fix uses Platform.OS detection:

- Android emulator → 10.0.2.2:8000
- iOS → localhost:8000

---

### App shows Los Angeles on map instead of real location

**Cause:** GPS coordinates are hardcoded placeholder values in
MapScreen.jsx — not yet wired to real device GPS.  
**Status:** Known issue, not yet fixed. Mahita (i3) owns this.

---

### Logout shows "successful" but doesn't actually log out

**Cause:** Logout logic in ProfileScreen.jsx or authService.js
is not clearing the session correctly.  
**Status:** Known issue, not yet fixed. Yash (i1) owns this.

---

### Trips screens show no data

**Cause:** backend/trips/urls.py has empty urlpatterns —
the Trips API has not been built yet.  
**Status:** Known issue. Karthik (i2) is building this.

---

### Metro bundler error after installing new package

**Fix:** Always clear the cache after installing packages:
npx expo start -c

---

## Git Issues

### "Your branch is behind develop by X commits"

**Fix:**
git fetch origin

git merge origin/develop

### Merge conflict on migrations

**Fix:** Do not resolve migration conflicts manually.
Tell i4 immediately — migration conflicts need careful handling
to avoid breaking the database schema.

### PR says "not mergeable"

**Fix:**
git fetch origin

git merge origin/develop

git push origin feature/your-branch-name
Then try the PR again on GitHub.
