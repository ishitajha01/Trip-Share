# TripShare API Documentation

> Written by i4 — Backend Core  
> Last updated: 16 June 2026

---

## Base URL
<http://127.0.0.1:8000/api/>

## Authentication

All endpoints marked 🔒 require this header:
Authorization: Bearer <access_token>

Get your access token from the login or register endpoint.

---

## Auth Endpoints

### Register

`POST /api/auth/register/`

Request body:

```json
{
  "username": "John Doe",
  "email": "john.doe@email.com",
  "password": "password123",
  "confirm_password": "password123",
  "phone": "9876543210"
}
```

Success response `201`:

```json
{
  "access": "eyJ...",
  "refresh": "eyJ...",
  "user": {
    "id": 1,
    "username": "John Doe",
    "email": "john.doe@email.com",
    "avatar": null,
    "is_guest": false
  }
}
```

---

### Login

`POST /api/auth/login/`

Request body:

```json
{
  "email": "john.doe@email.com",
  "password": "password123"
}
```

Success response `200`:

```json
{
  "access": "eyJ...",
  "refresh": "eyJ...",
  "user": {
    "id": 1,
    "username": "John Doe",
    "email": "john.doe@email.com",
    "avatar": null,
    "is_guest": false
  }
}
```

---

### Refresh Token

`POST /api/auth/token/refresh/`

Request body:

```json
{
  "refresh": "eyJ..."
}
```

Success response `200`:

```json
{
  "access": "eyJ..."
}
```

---

### Logout

`POST /api/auth/logout/` 🔒

Request body:

```json
{
  "refresh": "eyJ..."
}
```

Success response `200`:

```json
{
  "message": "Logout successful"
}
```

---

### Guest Login

`POST /api/auth/guest/`

Request body:

```json
{}
```

Success response `200`:

```json
{
  "access": "eyJ...",
  "refresh": "eyJ...",
  "user": {
    "id": 999,
    "username": "Guest User",
    "email": null,
    "avatar": null,
    "is_guest": true
  }
}
```

---

### Forgot Password (Request Reset)

`POST /api/auth/forgot-password/`

Request body:

```json
{
  "email": "john.doe@email.com"
}
```

Success response `200`:

```json
{
  "message": "Password reset link sent"
}
```

---

### Forgot Password (Confirm Reset)

`POST /api/auth/reset-password/`

Request body:

```json
{
  "token": "abc123xyz",
  "new_password": "newPassword123",
  "confirm_password": "newPassword123"
}
```

Success response `200`:

```json
{
  "message": "Password reset successful"
}
```

---

## Profile Endpoints

### Get Profile

`GET /api/profile/me/` 🔒

Success response `200`:

```json
{
  "id": 1,
  "username": "John Doe",
  "email": "john.doe@email.com",
  "avatar": null,
  "is_guest": false,
  "trips_created": 0,
  "trips_joined": 0
}
```

---

### Update Username

`PATCH /api/profile/me/` 🔒

Request body:

```json
{
  "username": "New Username"
}
```

Success response `200`:

```json
{
  "id": 1,
  "username": "New Username",
  "email": "john.doe@email.com",
  "avatar": null
}
```

---

### Upload Avatar

`PATCH /api/profile/avatar/` 🔒

Multipart form data: `avatar=image.jpg`

Success response `200`:

```json
{
  "id": 1,
  "username": "John Doe",
  "email": "john.doe@email.com",
  "avatar": "https://domain.com/media/avatar.jpg"
}
```

---

### Change Password

`POST /api/profile/change-password/` 🔒

Request body:

```json
{
  "current_password": "oldPassword123",
  "new_password": "newPassword123",
  "confirm_password": "newPassword123"
}
```

Success response `200`:

```json
{
  "message": "Password updated successfully"
}
```

---

### Delete Profile

`DELETE /api/profile/me/` 🔒

Success response `200`:

```json
{
  "message": "Account deleted successfully"
}
```

---

## Trip Endpoints

### List All Trips

`GET /api/trips/` 🔒

Success response `200`:

```json
[
  {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "name": "Goa Trip",
    "description": "Beach vacation",
    "is_public": true,
    "status": "active",
    "invite_code": "GOA12345",
    "owner": "John Doe",
    "start_date": "2026-06-01",
    "end_date": "2026-06-05",
    "created_at": "2026-05-20T10:00:00Z"
  }
]
```

---

### Create Trip

`POST /api/trips/` 🔒

Request body:

```json
{
  "name": "Goa Trip",
  "description": "Beach vacation",
  "is_public": true,
  "start_date": "2026-06-01",
  "end_date": "2026-06-05"
}
```

Success response `201`:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Goa Trip",
  "invite_code": "GOA12345",
  "status": "active"
}
```

---

### Get Trip Detail

`GET /api/trips/<trip_id>/` 🔒

Success response `200`:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Goa Trip",
  "description": "Beach vacation",
  "is_public": true,
  "status": "active",
  "invite_code": "GOA12345",
  "owner": "John Doe",
  "start_date": "2026-06-01",
  "end_date": "2026-06-05",
  "members": [
    {
      "username": "rahul",
      "role": "member",
      "is_online": true
    }
  ]
}
```

---

### Update Trip

`PATCH /api/trips/<trip_id>/` 🔒

Request body:

```json
{
  "name": "Updated Name",
  "is_public": false
}
```

Success response `200`:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Updated Name",
  "is_public": false
}
```

---

### Delete Trip

`DELETE /api/trips/<trip_id>/` 🔒

Success response `204 No Content`

---

### End Trip

`POST /api/trips/<trip_id>/end/` 🔒

Success response `200`:

```json
{
  "status": "ended"
}
```

---

## Invite Endpoints

### Join Trip by Invite Code

`POST /api/trips/join/` 🔒

Request body:

```json
{
  "invite_code": "GOA12345"
}
```

Success response `200`:

```json
{
  "trip_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "role": "member"
}
```

---

### Get Invite Link

`GET /api/trips/<trip_id>/invite/` 🔒

Success response `200`:

```json
{
  "invite_code": "GOA12345",
  "invite_link": "tripshare://join/GOA12345"
}
```

---

### Get Trip Members

`GET /api/trips/<trip_id>/members/` 🔒

Success response `200`:

```json
[
  {
    "username": "John Doe",
    "role": "owner",
    "is_online": true
  },
  {
    "username": "rahul",
    "role": "member",
    "is_online": false
  }
]
```

---

## Real-Time WebSocket

### Connect

ws://127.0.0.1:8000/ws/trip/<trip_id>/

### Send location update

```json
{
  "type": "location_update",
  "memberId": "user-uuid-here",
  "latitude": 15.2993,
  "longitude": 74.1240,
  "accuracy": 10.5
}
```

### Receive member location

```json
{
  "type": "location_update",
  "memberId": "user-uuid-here",
  "latitude": 15.2993,
  "longitude": 74.1240,
  "accuracy": 10.5
}
```

### Receive member status

```json
{
  "type": "member_status",
  "username": "rahul",
  "is_online": true
}
```

---

## Error Responses

| Code | Meaning |
|---|---|
| 400 | Bad request — check your request body |
| 401 | Unauthorized — missing or invalid token |
| 403 | Forbidden — you don't have permission |
| 404 | Not found |
| 500 | Server error — contact i4 |

---

## Notes for Frontend Team (i1, i2, i3)

### i1 — Auth

- Call `POST /api/auth/register/` on register form submit
- Call `POST /api/auth/login/` on login form submit
- Call `POST /api/auth/logout/` on logout
- Call `POST /api/auth/guest/` for guest access
- Save `access` token to AsyncStorage after login
- Send token in every 🔒 request header
- Call `GET /api/profile/me/` to load profile screen

### i2 — Trips

- Call `GET /api/trips/` for home screen trip list
- Call `POST /api/trips/` on create trip form submit
- Call `POST /api/trips/join/` with invite code to join a trip
- Call `GET /api/trips/<id>/invite/` to get shareable link
- Call `POST /api/trips/<id>/end/` to end a trip

### i3 — Map & Real-Time

- Connect to WebSocket at `ws://127.0.0.1:8000/ws/trip/<trip_id>/`
- Emit `location_update` every 5 seconds with GPS coordinates
- Listen for `location_update` events to update map markers
- Listen for `member_status` to show online/offline indicators

### While backend is in progress

Point `api/client.js` base URL to mock server:
<http://localhost:3001>

Switch to real backend when ready:
<http://127.0.0.1:8000/api/>
