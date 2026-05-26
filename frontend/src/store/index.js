import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice'; // This looks for authSlice.js in the same src/store folder
import tripReducer from './tripSlice'; // This looks for tripSlice.js in the same src/store folder

export const store = configureStore({
  reducer: {
    auth: authReducer,
    trips: tripReducer,
  },
});