// src/store/tripSlice.js
// Intern 2 (I2) - Redux Toolkit Slice for Trip State Management

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  fetchTripsApi,
  createTripApi,
  fetchTripDetailsApi,
  joinTripApi,
} from '../api/tripApi';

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
 */
export const createTrip = createAsyncThunk(
  'trips/createTrip',
  async (tripData, { rejectWithValue }) => {
    try {
      const data = await createTripApi(tripData);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data || err.message);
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
 * Join a trip using a shared invite token.
 */
export const joinTrip = createAsyncThunk(
  'trips/joinTrip',
  async (inviteToken, { rejectWithValue }) => {
    try {
      const data = await joinTripApi(inviteToken);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

// ─────────────────────────────────────────────
// SLICE
// ─────────────────────────────────────────────

const tripSlice = createSlice({
  name: 'trips',
  initialState: {
    trips: [],          // Full list of user's trips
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
  },
  extraReducers: (builder) => {
    // ── fetchTrips ───────────────────────────────────────────────
    builder
      .addCase(fetchTrips.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTrips.fulfilled, (state, action) => {
        state.loading = false;
        state.trips = action.payload;
      })
      .addCase(fetchTrips.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ── createTrip ───────────────────────────────────────────────
    builder
      .addCase(createTrip.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createTrip.fulfilled, (state, action) => {
        state.loading = false;
        // Prepend the newly created trip to the top of the list
        state.trips.unshift(action.payload);
        state.currentTrip = action.payload;
      })
      .addCase(createTrip.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ── fetchTripDetails ─────────────────────────────────────────
    builder
      .addCase(fetchTripDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTripDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.currentTrip = action.payload;
      })
      .addCase(fetchTripDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ── joinTrip ─────────────────────────────────────────────────
    builder
      .addCase(joinTrip.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(joinTrip.fulfilled, (state, action) => {
        state.loading = false;
        state.currentTrip = action.payload;
        // Also push into the trips list if not already present
        const exists = state.trips.some((t) => t.id === action.payload.id);
        if (!exists) {
          state.trips.unshift(action.payload);
        }
      })
      .addCase(joinTrip.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearCurrentTrip, clearTripError, updateTripMembers, updateTripStatus } =
  tripSlice.actions;

export default tripSlice.reducer;