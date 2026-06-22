# TripShare — Environment Setup Guide

> Written by i4 — Backend Core & DevOps  
> Last updated: 23 June 2026

This guide walks you through setting up the TripShare development
environment on a Windows machine from scratch.

---

## Prerequisites

Make sure you have all of these installed before starting:

| Tool | Version | Download |
|---|---|---|
| Python | 3.11+ | <https://python.org> |
| Node.js | LTS | <https://nodejs.org> |
| Git | Latest | <https://git-scm.com> |
| PostgreSQL | 15+ | <https://postgresql.org> |
| Memurai (Redis for Windows) | Latest | <https://memurai.com> |
| VS Code | Latest | <https://code.visualstudio.com> |

To verify each one is installed, run:

python --version

node --version

git --version

---

## Step 1 — Clone the Repository

git clone <https://github.com/snehith993/Trip-Share>

cd Trip-Share

---

## Step 2 — Switch to Your Branch

git checkout feature/your-branch-name

Branches:

- feature/i1-auth-profile → Yashu
- feature/i2-trips-invite → Karthik
- feature/i3-map-realtime → Mahita
- feature/i4-backend-core → Ishita

---

## Step 3 — Set Up the Backend

cd backend

python -m venv venv

venv\Scripts\activate

pip install -r requirements.txt

You should see (venv) at the start of your terminal line after activation.

---

## Step 4 — Configure Environment Variables

Copy the example env file:
cp .env.example .env

Open .env and fill in your values:
SECRET_KEY=django-insecure-tripshare-dev-key-change-in-production

DEBUG=True

DB_NAME=tripshare_db

DB_USER=postgres

DB_PASSWORD=your_postgres_password_here

DB_HOST=localhost

DB_PORT=5432

REDIS_URL=redis://localhost:6379

Replace your_postgres_password_here with the password you set
when installing PostgreSQL.

---

## Step 5 — Create the Database

Open pgAdmin → right click Databases → Create → Database  
Name it exactly: tripshare_db

Or run in terminal:
psql -U postgres

CREATE DATABASE tripshare_db;

\q

---

## Step 6 — Run Migrations

python manage.py migrate

You should see all migrations applying cleanly with OK next to each one.

---

## Step 7 — Create Admin User

python manage.py createsuperuser

Follow the prompts to set a username and password.

---

## Step 8 — Start Redis (Memurai)

Memurai runs as a Windows service and starts automatically after
installation. To verify it is running, open Task Manager and look
for Memurai in the Services tab.

If it is not running, open the Start menu, search for Memurai,
and start the service.

---

## Step 9 — Start the Backend Server

python manage.py runserver

Open your browser and go to <http://127.0.0.1:8000/admin>  
If you see the Django admin login page, the backend is running correctly.

---

## Step 10 — Set Up the Frontend

Open a new terminal (keep backend running in the first one):
cd frontend

npm install

npx expo start -c

---

## Step 11 — Run the Mock Server (optional)

If you need fake data while the real backend is in progress:
npm install -g json-server

json-server --watch backend/mock/db.json --port 3001

Mock data available at:

- <http://localhost:3001/users>
- <http://localhost:3001/trips>
- <http://localhost:3001/members>
- <http://localhost:3001/locations>

---

## Daily Workflow

Every morning before starting work:
git checkout feature/your-branch-name

git fetch origin

git merge origin/develop

Every evening after finishing work:
git add .

git commit -m "feat: description of what you did"

git push origin feature/your-branch-name

Never push directly to develop or main.

---

## Android Emulator Base URL

When making API calls from the Android emulator, localhost does
not point to your computer. Use this instead:

- Android emulator → <http://10.0.2.2:8000/api/>
- iOS simulator → <http://localhost:8000/api/>
- Physical device → your computer's WiFi IP address (e.g. <http://192.168.x.x:8000/api/>)

The frontend api/client.js already handles this automatically
using Platform.OS detection.
