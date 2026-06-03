import { createSlice } from '@reduxjs/toolkit';

const locationSlice = createSlice({
  name: 'location',
  initialState: {
    currentLocation: null,
    memberLocations: {},
    onlineStatus: {},
    isTracking: false,
    error: null,
  },
  reducers: {
    setCurrentLocation: (state, action) => {
      const { latitude, longitude, accuracy } = action.payload;
      state.currentLocation = { latitude, longitude, accuracy };
    },
    updateMemberLocation: (state, action) => {
      const { memberId, latitude, longitude, accuracy } = action.payload;
      state.memberLocations[memberId] = {
        latitude,
        longitude,
        accuracy,
        updatedAt: new Date().toISOString(),
      };
    },
    setMemberOnlineStatus: (state, action) => {
      const { memberId, isOnline } = action.payload;
      state.onlineStatus[memberId] = isOnline;
    },
    setTracking: (state, action) => {
      state.isTracking = action.payload;
    },
    setLocationError: (state, action) => {
      state.error = action.payload;
    },
    clearLocations: (state) => {
      state.currentLocation = null;
      state.memberLocations = {};
      state.onlineStatus = {};
      state.isTracking = false;
      state.error = null;
    },
  },
});

export const {
  setCurrentLocation,
  updateMemberLocation,
  setMemberOnlineStatus,
  setTracking,
  setLocationError,
  clearLocations,
} = locationSlice.actions;

export const selectCurrentLocation = (state) => state.location.currentLocation;
export const selectMemberLocations = (state) => state.location.memberLocations;
export const selectOnlineStatus = (state) => state.location.onlineStatus;
export const selectIsTracking = (state) => state.location.isTracking;

export default locationSlice.reducer;