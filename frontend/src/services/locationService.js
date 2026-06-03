import * as Location from 'expo-location';
import { emitLocationUpdate } from './socketService';
import { setCurrentLocation, setTracking, setLocationError } from '../store/locationSlice';

let locationSubscription = null;
let reduxDispatch = null;

// Call this once from MapScreen to give locationService access to Redux dispatch
export const initLocationService = (dispatch) => {
  reduxDispatch = dispatch;
};

export const requestLocationPermission = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.warn('[Location] Permission denied');
      if (reduxDispatch) reduxDispatch(setLocationError('Location permission denied'));
      return false;
    }
    console.log('[Location] Permission granted');
    return true;
  } catch (err) {
    console.error('[Location] Permission error:', err);
    if (reduxDispatch) reduxDispatch(setLocationError('Failed to request location permission'));
    return false;
  }
};

export const startLocationTracking = async (tripId) => {
  const hasPermission = await requestLocationPermission();
  if (!hasPermission) return;

  // Clear any existing subscription
  stopLocationTracking();

  if (reduxDispatch) reduxDispatch(setTracking(true));

  locationSubscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      distanceInterval: 10,   // Update every 10 meters
      timeInterval: 5000,     // Update every 5 seconds
    },
    (location) => {
      const { latitude, longitude, accuracy } = location.coords;
      console.log('[Location] Update:', latitude, longitude);

      // Dispatch to Redux so MapScreen can render the marker
      if (reduxDispatch) {
        reduxDispatch(setCurrentLocation({ latitude, longitude, accuracy }));
      }

      // Stage 5: emit to socket when connected
      emitLocationUpdate(tripId, { latitude, longitude, accuracy });
    }
  );

  console.log('[Location] Tracking started');
};

export const stopLocationTracking = () => {
  if (locationSubscription) {
    locationSubscription.remove();
    locationSubscription = null;
    if (reduxDispatch) reduxDispatch(setTracking(false));
    console.log('[Location] Tracking stopped');
  }
};