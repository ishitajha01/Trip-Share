import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import locationReducer from './locationSlice';
import tripReducer from './tripSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    location: locationReducer,
    trips: tripReducer,
  },
});

export default store;
