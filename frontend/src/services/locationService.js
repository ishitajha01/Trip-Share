import * as Location from 'expo-location';
import { emitLocationUpdate } from './socketService';

let locationSubscription = null;

export const requestLocationPermission = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.warn('[Location] Permission denied');
      return false;
    }
    console.log('[Location] Permission granted');
    return true;
  } catch (err) {
    console.error('[Location] Permission error:', err);
    return false;
  }
};

export const startLocationTracking = async (tripId) => {
  const hasPermission = await requestLocationPermission();
  if (!hasPermission) return;

  // Clear any existing subscription
  stopLocationTracking();

  locationSubscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      distanceInterval: 10,   // Update every 10 meters
      timeInterval: 5000,     // Update every 5 seconds
    },
    (location) => {
      const { latitude, longitude, accuracy } = location.coords;
      console.log('[Location] Update:', latitude, longitude);
      emitLocationUpdate(tripId, { latitude, longitude, accuracy });
    }
  );

  console.log('[Location] Tracking started');
};

export const stopLocationTracking = () => {
  if (locationSubscription) {
    locationSubscription.remove();
    locationSubscription = null;
    console.log('[Location] Tracking stopped');
  }
};