// src/fixtures/tripFixtures.js
// ─────────────────────────────────────────────────────────────────────────────
// CENTRALIZED TRIP MOCK DATA — I2 Trips & Invite Domain
//
// PURPOSE:
//   Single source of truth for all frontend fixture/testing data used across
//   the trips screen domain. Decouples static test state from UI component
//   logic so that each screen can be switched to live Redux selectors by
//   changing a single import line per file — zero layout changes required.
//
// USAGE:
//   import {
//     MOCK_PREVIEW_MEMBERS,
//     MOCK_TRIP_DETAILS,
//     MOCK_LOCATION_MEMBERS,
//     MOCK_DETAIL_MEMBERS,
//     CONFETTI,
//   } from '../../../fixtures/tripFixtures';
//
// BACKEND SWAP CHECKLIST (per fixture):
//   [ ] MOCK_PREVIEW_MEMBERS  → replace with joinTrip API response: trip.members slice
//   [ ] MOCK_TRIP_DETAILS     → replace with fetchTripDetails API response: currentTrip object
//   [ ] MOCK_LOCATION_MEMBERS → replace with currentTrip.trip_members from Redux tripSlice
//   [ ] MOCK_DETAIL_MEMBERS   → replace with currentTrip.trip_members from Redux tripSlice
//   [ ] CONFETTI              → pure UI constant — never replaced; stays here permanently
//
// FIELD CONTRACT:
//   All field names in this file match exactly the property keys consumed by
//   the rendering components in src/screens/trips/. Do NOT rename fields here
//   without updating every screen that references them.
// ─────────────────────────────────────────────────────────────────────────────


// ─────────────────────────────────────────────────────────────────────────────
// 1. MOCK_PREVIEW_MEMBERS
// ─────────────────────────────────────────────────────────────────────────────
// Consumer:  JoinTripScreen.jsx
// Renders:   Horizontally stacked, overlapping circular avatar bubbles on the
//            join confirmation gateway screen.
// Backend:   Will be sourced from joinTrip(inviteCode) thunk response payload:
//            action.payload.trip.members — a lightweight preview slice (no
//            location data needed on this screen).
//
// Field map:
//   id        — unique string key for React list rendering
//   initials  — two-character uppercase display string inside the circle
//   color     — hex background fill for the avatar circle
// ─────────────────────────────────────────────────────────────────────────────
export const MOCK_PREVIEW_MEMBERS = [
  { id: '1', initials: 'JD', color: '#3B82F6' }, // John Doe     — blue
  { id: '2', initials: 'RV', color: '#10B981' }, // Rahul Verma  — emerald
  { id: '3', initials: 'AS', color: '#8B5CF6' }, // Akash Singh  — violet
  { id: '4', initials: 'NS', color: '#F59E0B' }, // Neha Sharma  — amber
];


// ─────────────────────────────────────────────────────────────────────────────
// 2. MOCK_TRIP_DETAILS
// ─────────────────────────────────────────────────────────────────────────────
// Consumer:  TripDetailScreen.jsx, MembersLocationScreen.jsx (header metadata)
// Renders:   Hero banner overlay text, date range, active badge, invite link,
//            and trip header title + online count.
// Backend:   Will be sourced from fetchTripDetails(tripId) thunk response:
//            dispatched into Redux as currentTrip. Screens will read via:
//            const currentTrip = useSelector(state => state.trips.currentTrip)
//
// Field map:
//   id              — trip primary key (used as socket room suffix: trip_{id})
//   name            — display title shown in hero overlay and screen headers
//   startDate       — human-readable start date string for display
//   endDate         — human-readable end date string for display
//   dateRange       — pre-formatted "Start - End" string for single-line display
//   status          — "active" | "past" | "cancelled" — drives Active badge
//   isActive        — boolean shorthand derived from status === 'active'
//   creatorName     — display name of the trip organiser
//   memberCount     — total number of members including organiser
//   onlineCount     — count of members currently online (socket-driven in prod)
//   inviteCode     — short alphanumeric token appended to the share URL
//   inviteLink      — full display URL shown in the invite link pill
//   coverImageUri   — remote URI for the hero banner ImageBackground
// ─────────────────────────────────────────────────────────────────────────────
export const MOCK_TRIP_DETAILS = {
  id:             'trip_goa_2024',
  name:           'Goa Friends Trip',
  startDate:      'May 20, 2024',
  endDate:        'May 25, 2024',
  dateRange:      'May 20 - May 25, 2024',
  status:         'active',
  isActive:       true,
  creatorName:    'John Doe',
  memberCount:    5,
  onlineCount:    5,
  inviteCode:    'ABCD1234',
  inviteLink:     'tripshare.app/join/ABCD1234',
  coverImageUri:  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
};


// ─────────────────────────────────────────────────────────────────────────────
// 3. MOCK_LOCATION_MEMBERS
// ─────────────────────────────────────────────────────────────────────────────
// Consumer:  MembersLocationScreen.jsx
// Renders:   Full member roster rows in the segmented Members tab, including
//            avatar, name, current location string, relative time, and online dot.
// Backend:   Will be sourced from currentTrip.trip_members in Redux tripSlice,
//            populated by fetchTripDetails(tripId). Online status and location
//            will be updated in real time via Socket.IO events:
//              member_presence_update → is_online field
//              location_update (I3)   → location + timeAgo fields
//
// Field map:
//   id         — unique string key for FlatList keyExtractor
//   username   — full display name rendered as the primary row label
//   role       — 'organiser' | 'member' — for future role badge rendering
//   location   — current location string shown as row subtext
//   timeAgo    — relative time string since last known location update
//   is_online  — boolean driving the green (#22C55E) / grey (#9CA3AF) dot
//   avatar     — null in fixture phase; will be a URI string from backend
//   isYou      — boolean identifying the current authenticated user's row
// ─────────────────────────────────────────────────────────────────────────────
export const MOCK_LOCATION_MEMBERS = [
  {
    id:        '1',
    username:  'John Doe',
    role:      'organiser',
    location:  'Current Location',
    timeAgo:   'Just now',
    is_online: true,
    avatar:    null,
    isYou:     true,
  },
  {
    id:        '2',
    username:  'Rahul Verma',
    role:      'member',
    location:  'Calangute, Goa',
    timeAgo:   '1 min ago',
    is_online: true,
    avatar:    null,
    isYou:     false,
  },
  {
    id:        '3',
    username:  'Akash Singh',
    role:      'member',
    location:  'Anjuna, Goa',
    timeAgo:   '2 mins ago',
    is_online: true,
    avatar:    null,
    isYou:     false,
  },
  {
    id:        '4',
    username:  'Neha Sharma',
    role:      'member',
    location:  'Vagator, Goa',
    timeAgo:   '3 mins ago',
    is_online: true,
    avatar:    null,
    isYou:     false,
  },
  {
    id:        '5',
    username:  'Rohit Kumar',
    role:      'member',
    location:  'Mapusa, Goa',
    timeAgo:   '5 mins ago',
    is_online: false,
    avatar:    null,
    isYou:     false,
  },
];


// ─────────────────────────────────────────────────────────────────────────────
// 4. MOCK_DETAIL_MEMBERS
// ─────────────────────────────────────────────────────────────────────────────
// Consumer:  TripDetailScreen.jsx
// Renders:   Compact member rows inside the "Members (5)" card — avatar,
//            name, "You" label, and trailing online dot.
// Backend:   Same Redux source as MOCK_LOCATION_MEMBERS (currentTrip.trip_members)
//            but this screen only needs a subset of fields — no location or
//            timeAgo required at the detail card level.
//
// Field map:
//   id         — unique string key for list rendering
//   username   — full display name
//   is_online  — boolean driving the trailing green/grey indicator dot
//   isYou      — boolean showing the " You" suffix label on the current user
// ─────────────────────────────────────────────────────────────────────────────
export const MOCK_DETAIL_MEMBERS = [
  { id: '1', username: 'John Doe',    is_online: true,  isYou: true  },
  { id: '2', username: 'Rahul Verma', is_online: true,  isYou: false },
  { id: '3', username: 'Akash Singh', is_online: true,  isYou: false },
];


// ─────────────────────────────────────────────────────────────────────────────
// 5. CONFETTI
// ─────────────────────────────────────────────────────────────────────────────
// Consumer:  TripEndedScreen.jsx
// Renders:   Absolute-positioned decorative confetti dot particles surrounding
//            the success badge illustration. Pure UI constant — this data has
//            no backend equivalent and will never be replaced by an API call.
//            It lives here for centralisation and to keep TripEndedScreen lean.
//
// Field map:
//   color  — hex background fill of the confetti piece
//   top    — absolute top offset in pixels within the 300×160 confetti canvas
//   left   — absolute left offset in pixels within the 300×160 confetti canvas
//   w      — width of the piece in pixels
//   h      — height of the piece in pixels
//   r      — rotation angle in degrees (used in transform: [{ rotate }])
//   br     — borderRadius of the piece (0 = sharp rectangle, high = circle)
// ─────────────────────────────────────────────────────────────────────────────
export const CONFETTI = [
  // Top row — scattered above the badge
  { color: '#3B82F6', top: 12,  left: 52,  w: 8,  h: 8,  r: 0,   br: 2  }, // blue square
  { color: '#F59E0B', top: 28,  left: 78,  w: 6,  h: 6,  r: 30,  br: 1  }, // amber
  { color: '#EF4444', top: 8,   left: 108, w: 7,  h: 7,  r: 15,  br: 4  }, // red
  { color: '#8B5CF6', top: 20,  left: 138, w: 5,  h: 10, r: -20, br: 2  }, // violet tall
  { color: '#10B981', top: 6,   left: 168, w: 8,  h: 5,  r: 10,  br: 1  }, // emerald wide
  { color: '#F59E0B', top: 36,  left: 192, w: 6,  h: 6,  r: 40,  br: 6  }, // amber dot
  { color: '#3B82F6', top: 14,  left: 218, w: 5,  h: 9,  r: -10, br: 2  }, // blue tall
  { color: '#EF4444', top: 30,  left: 248, w: 7,  h: 7,  r: 25,  br: 7  }, // red dot
  // Bottom row — scattered below the badge
  { color: '#8B5CF6', top: 130, left: 48,  w: 6,  h: 6,  r: 15,  br: 6  },
  { color: '#10B981', top: 118, left: 76,  w: 8,  h: 5,  r: -30, br: 1  },
  { color: '#F59E0B', top: 138, left: 108, w: 5,  h: 9,  r: 20,  br: 2  },
  { color: '#3B82F6', top: 122, left: 140, w: 7,  h: 7,  r: 0,   br: 7  },
  { color: '#EF4444', top: 134, left: 170, w: 9,  h: 5,  r: -15, br: 1  },
  { color: '#8B5CF6', top: 116, left: 202, w: 6,  h: 10, r: 10,  br: 2  },
  { color: '#F59E0B', top: 128, left: 234, w: 7,  h: 7,  r: 35,  br: 7  },
];
