# TripShare — Real-Time Trip Location Sharing App

---

# Features

## Authentication
- User Registration
- JWT Login Authentication
- Guest Access
- Secure Session Management

---

## Trip Management
- Create New Trip
- Edit Trip
- Delete Trip
- End Trip
- Public / Private Trips

---

## Real-Time Location Sharing
- Live GPS Tracking
- Member Online Status
- Real-Time Map Updates
- Background Location Sync

---

## Shareable Invite System
- Share Trip Link
- QR Code Invite
- Join Without Login (Optional)

---

## Map Integration
- Open Street Map
- Current User Location

---

# Application Architecture

```text
                     ┌────────────────────┐
                     │   React Native App │
                     │  (Android)         │
                     └─────────┬──────────┘
                               │
                        REST API Calls
                               │
                     ┌─────────▼──────────┐
                     │ Django REST API    │
                     │  Python Backend    │
                     └─────────┬──────────┘
                               │
                  ┌────────────┴────────────┐
                  │                         │
        ┌─────────▼─────────┐    ┌─────────▼─────────┐
        │ PostgreSQL DB     │    │ Redis + Channels  │
        │ User & Trip Data  │    │ WebSocket Server  │
        └───────────────────┘    └─────────┬─────────┘
                                           │
                                 Real-Time Location
                                           │
                                  ┌────────▼────────┐
                                  │ Live Map Sync   │
                                  └─────────────────┘
```

---

## Tech Stack

## Frontend

| Technology | Usage |
|---|---|
| React Native | Mobile Development |
| React Navigation | App Navigation |
| Redux Toolkit | State Management |
| Axios | API Calls |
| React Native Maps | Open Street Maps |
| Socket.IO Client | Real-Time Updates |
| AsyncStorage | Local Storage |

---


