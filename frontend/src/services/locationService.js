import * as Location from 'expo-location';

export async function watchTripLocation(onLocation) {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Location permission was denied.');
  return Location.watchPositionAsync(
    { accuracy: Location.Accuracy.Balanced, distanceInterval: 10, timeInterval: 5000 },
    ({ coords: { latitude, longitude, accuracy } }) => onLocation({ latitude, longitude, accuracy })
  );
}
