// src/store/tripSlice.js
// Intern 2 (I2) - Redux Toolkit Slice for Trip State Management
//
// ── PATCH NOTES ──────────────────────────────────────────────────────────────
//
//   FIX 1 — createTrip.fulfilled unshift crash
//     ROOT CAUSE: createTrip.fulfilled called state.trips.unshift() with no
//     prior array guard. If state.trips was corrupted to null/undefined at
//     runtime (e.g. via an upstream store reset, a bad rehydration, or a
//     concurrent action that nullified the field), the .unshift() call threw:
//       TypeError: Cannot read property 'unshift' of null
//     The initialState sets trips: [] correctly, but runtime corruption is
//     possible — defensive rehydration is required at every mutation site.
//
//   FIX 2 — Array guard added to createTrip.fulfilled
//     A symmetric defensive rehydration block (matching the one already present
//     in joinTrip.fulfilled) is now applied at the top of createTrip.fulfilled:
//       if (!state.trips || !Array.isArray(state.trips)) { state.trips = []; }
//     This prevents .unshift() from ever executing against a non-array value.
//
//   FIX 3 — createTrip.fulfilled now maps snake_case → camelCase
//     The fulfilled handler normalizes the API payload to camelCase before
//     writing to the store, consistent with joinTrip.fulfilled and the
//     established data contract (API → snake_case in, camelCase stored in Redux).
//
//   FIX 4 — createTrip.pending guard added
//     state.trips is rehydrated to [] in the pending handler too, so that
//     a corrupted state is repaired before the network round-trip completes
//     rather than only when the response arrives.
//
//   NO CHANGES to: async thunk bodies, joinTrip handler, socket action reducers,
//   fetchTrips handler, fetchTripDetails handler, initialState shape,
//   exported action names, or thunk action type strings.

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  fetchTripsApi,
  createTripApi,
  fetchTripDetailsApi,
  joinTripApi,
} from '../api/tripApi';

// ─────────────────────────────────────────────
// PAYLOAD GUARDS / NORMALIZATION HELPERS
// ─────────────────────────────────────────────

const extractTripPayload = (payload) => {
  if (!payload || typeof payload !== 'object') return null;
  return payload.trip && typeof payload.trip === 'object' ? payload.trip : payload;
};

const hasUsableTripId = (payload) => {
  const trip = extractTripPayload(payload);
  return Boolean(trip?.id);
};

const getRejectedMessage = (err, fallback = 'Trip request failed.') => {
  const raw = err?.response?.data || err?.message || err;

  if (!raw) return fallback;
  if (typeof raw === 'string') return raw;
  if (typeof raw.detail === 'string') return raw.detail;
  if (typeof raw.message === 'string') return raw.message;

  try {
    return JSON.stringify(raw);
  } catch {
    return fallback;
  }
};

// ─────────────────────────────────────────────
// ASYNC THUNKS
// ─────────────────────────────────────────────

/**
 * Fetch all trips for the current user.
 */
export const fetchTrips = createAsyncThunk(
  'trips/fetchTrips',
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchTripsApi();
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

/**
 * Create a new trip and return the created trip object.
 * Payload shape sent (snake_case — matches Django TripSerializer):
 *   { name, description, start_date, end_date, is_private }
 */
export const createTrip = createAsyncThunk(
  'trips/createTrip',
  async (tripData, { rejectWithValue }) => {
    try {
      const data = await createTripApi(tripData);

      if (!data) {
        return rejectWithValue('Create trip failed: server returned an empty response body.');
      }

      if (!hasUsableTripId(data)) {
        return rejectWithValue(
          'Create trip failed: server response did not include a valid trip id.'
        );
      }

      return data;
    } catch (err) {
      return rejectWithValue(getRejectedMessage(err, 'Create trip failed.'));
    }
  }
);

/**
 * Fetch full details for a single trip by id.
 */
export const fetchTripDetails = createAsyncThunk(
  'trips/fetchTripDetails',
  async (id, { rejectWithValue }) => {
    try {
      const data = await fetchTripDetailsApi(id);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

/**
 * Join a trip using a shared invite code.
 */
export const joinTrip = createAsyncThunk(
  'trips/joinTrip',
  async (inviteCode, { rejectWithValue }) => {
    try {
      const data = await joinTripApi(inviteCode);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

// ─────────────────────────────────────────────
// SHARED NORMALIZER
// ─────────────────────────────────────────────

/**
 * Normalizes a raw API trip payload (snake_case) into the camelCase shape
 * stored in Redux state.
 *
 * Data contract:
 *   API / network layer  → snake_case  (start_date, end_date, is_private, invite_code)
 *   Redux state / UI     → camelCase   (startDate,  endDate,  isPrivate,  inviteCode)
 *
 * Called by both createTrip.fulfilled and joinTrip.fulfilled so the mapping
 * logic lives in one place and stays consistent.
 */
const normalizeTrip = (payload) => ({
  ...payload,
  id:          payload.id,
  name:        payload.name,
  description: payload.description,
  startDate:   payload.start_date ?? payload.startDate,    // snake_case API  → camelCase Redux
  endDate:     payload.end_date ?? payload.endDate,         // snake_case API  → camelCase Redux
  isPrivate:   payload.is_private ?? payload.isPrivate,     // snake_case API  → camelCase Redux
  inviteCode:  payload.invite_code ?? payload.inviteCode,   // snake_case API  → camelCase Redux
  status:      payload.status || 'active',
  isActive:    payload.status === 'active',
  memberCount: payload.member_count ?? payload.memberCount ?? 0,
  memberAvatars: payload.memberAvatars ?? [],
  dateRange: payload.dateRange ?? [payload.start_date, payload.end_date].filter(Boolean).join(' – '),
  location: payload.location ?? '',
  members:     payload.trip_members || payload.members || [],
});

// ─────────────────────────────────────────────
// SLICE
// ─────────────────────────────────────────────

const tripSlice = createSlice({
  name: 'trips',
  initialState: {
    trips: [],          // Full list of user's trips — MUST always be an array
    currentTrip: null,  // Currently viewed / joined trip
    loading: false,     // Global loading flag for any in-flight request
    error: null,        // Last error message string or object
  },
  reducers: {
    /**
     * Manually clear currentTrip when leaving a trip detail screen.
     * Call: dispatch(clearCurrentTrip())
     */
    clearCurrentTrip(state) {
      state.currentTrip = null;
    },
    /**
     * Manually clear any stale error.
     * Call: dispatch(clearTripError())
     */
    clearTripError(state) {
      state.error = null;
    },
    // ── SOCKET.IO HOOK POINT ──────────────────────────────────────
    // When a real-time member-joined event fires from Django Channels,
    // dispatch this action with the updated member list payload.
    // Example usage inside your socket service:
    //   socket.on('member_joined', (payload) => dispatch(updateTripMembers(payload)));
    updateTripMembers(state, action) {
      if (state.currentTrip && state.currentTrip.id === action.payload.tripId) {
        state.currentTrip.members = action.payload.members;
      }
    },
    // ── SOCKET.IO HOOK POINT ──────────────────────────────────────
    // When a trip status changes (e.g., trip ended), update the list entry.
    // Example:
    //   socket.on('trip_status_changed', (payload) => dispatch(updateTripStatus(payload)));
    updateTripStatus(state, action) {
      const idx = state.trips.findIndex((t) => t.id === action.payload.tripId);
      if (idx !== -1) {
        state.trips[idx].status = action.payload.status;
      }
      if (state.currentTrip?.id === action.payload.tripId) {
        state.currentTrip.status = action.payload.status;
      }
    },
    // ── SOCKET.IO HOOK POINT (I3 integration) ────────────────────
    // Dispatched by I3's socket service when a member's online/offline
    // status changes. Updates the presence indicator in MembersLocationScreen.
    //   socket.on('member_presence_update', ({ userId, is_online }) =>
    //     dispatch(updateMemberPresence({ userId, is_online })));
    updateMemberPresence(state, action) {
      if (!state.currentTrip?.members) return;
      const member = state.currentTrip.members.find(
        (m) => (m.user?.id ?? m.id) === action.payload.userId
      );
      if (member) {
        member.is_online = action.payload.is_online;
      }
    },
    // ── SOCKET.IO HOOK POINT (I3 integration) ────────────────────
    // Dispatched by I3's socket service when a member's GPS coordinates update.
    //   socket.on('location_update', ({ userId, latitude, longitude }) =>
    //     dispatch(updateMemberLocation({ userId, latitude, longitude })));
    updateMemberLocation(state, action) {
      if (!state.currentTrip?.members) return;
      const member = state.currentTrip.members.find(
        (m) => (m.user?.id ?? m.id) === action.payload.userId
      );
      if (member) {
        member.latitude  = action.payload.latitude;
        member.longitude = action.payload.longitude;
      }
    },
  },
  extraReducers: (builder) => {
    // ── fetchTrips ───────────────────────────────────────────────
    builder
      .addCase(fetchTrips.pending, (state) => {
        state.loading = true;
        state.error   = null;
      })
      .addCase(fetchTrips.fulfilled, (state, action) => {
        state.loading = false;
        // API returns an array directly; guard against a malformed envelope
        state.trips = Array.isArray(action.payload) ? action.payload.map(normalizeTrip) : [];
      })
      .addCase(fetchTrips.rejected, (state, action) => {
        state.loading = false;
        state.error   = action.payload;
      });

    // ── createTrip ───────────────────────────────────────────────
    builder
      .addCase(createTrip.pending, (state) => {
        state.loading = true;
        state.error   = null;
        // 🛡️ DEFENSIVE REHYDRATION: repair trips before the network round-trip
        // completes so that if the response arrives and fulfilled fires, the
        // .unshift() below always has a valid array to operate on.
        if (!state.trips || !Array.isArray(state.trips)) {
          state.trips = [];
        }
      })
      .addCase(createTrip.fulfilled, (state, action) => {
        state.loading = false;
        state.error   = null;

        const rawTrip = extractTripPayload(action.payload);

        if (!rawTrip?.id) {
          console.warn(
            '[tripSlice] createTrip.fulfilled received an invalid payload; skipping state mutation.',
            action.payload
          );
          return;
        }

        // 🛡️ DEFENSIVE REHYDRATION: guard against runtime corruption of
        // state.trips. initialState sets this to [] but concurrent actions,
        // upstream store resets, or bad rehydration from persistence layers
        // can corrupt it to null/undefined at runtime. Without this check,
        // .unshift() throws: "Cannot read property 'unshift' of null".
        if (!state.trips || !Array.isArray(state.trips)) {
          state.trips = [];
        }

        // Normalize snake_case API payload → camelCase Redux state.
        // State must never store raw snake_case keys — all consumer
        // components read camelCase properties (startDate, endDate, etc.).
        const normalizedTrip = normalizeTrip(rawTrip);

        // Prepend the newly created trip to the top of the list so it
        // appears first in HomeScreen's FlatList immediately after creation.
        state.trips.unshift(normalizedTrip);

        // Set as currentTrip so TripDetailScreen can read it immediately
        // via useSelector without waiting for a separate fetchTripDetails call.
        state.currentTrip = normalizedTrip;
      })
      .addCase(createTrip.rejected, (state, action) => {
        state.loading = false;
        state.error   = action.payload;
      });

    // ── fetchTripDetails ─────────────────────────────────────────
    builder
      .addCase(fetchTripDetails.pending, (state) => {
        state.loading = true;
        state.error   = null;
      })
      .addCase(fetchTripDetails.fulfilled, (state, action) => {
        state.loading    = false;
        // fetchTripDetails returns the full detail shape (including nested
        // trip_members). Store it as-is so TripDetailScreen can access
        // the raw nested structure; dual-read guards handle field name parity.
        state.currentTrip = action.payload?.id ? normalizeTrip(action.payload) : null;
      })
      .addCase(fetchTripDetails.rejected, (state, action) => {
        state.loading = false;
        state.error   = action.payload;
      });

    // ── joinTrip ─────────────────────────────────────────────────
    builder
      .addCase(joinTrip.pending, (state) => {
        state.loading = true;
        state.error   = null;
      })
      .addCase(joinTrip.fulfilled, (state, action) => {
        state.loading = false;
        state.error   = null;

        // 🛡️ DEFENSIVE REHYDRATION (symmetric with createTrip.fulfilled)
        if (!state.trips || !Array.isArray(state.trips)) {
          state.trips = [];
        }

        // Backend join endpoint returns { detail, trip } envelope.
        // Extract the nested trip object; fall back to the raw payload
        // in case the backend returns the trip object directly.
        const rawTrip = action.payload.trip || action.payload;

        const normalizedTrip = normalizeTrip(rawTrip);

        state.trips.unshift(normalizedTrip);
        state.currentTrip = normalizedTrip;
      })
      .addCase(joinTrip.rejected, (state, action) => {
        state.loading = false;
        state.error   = action.payload;
      });
  },
});

export const {
  clearCurrentTrip,
  clearTripError,
  updateTripMembers,
  updateTripStatus,
  updateMemberPresence,
  updateMemberLocation,
} = tripSlice.actions;

export default tripSlice.reducer;
