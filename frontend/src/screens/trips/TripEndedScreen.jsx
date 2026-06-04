// src/screens/trips/TripEndedScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: Structural Wireframe / Bare-Minimum Placeholder
//
// PURPOSE:
//   End state screen shown when a trip's status changes to 'past' or 'cancelled'.
//   Displays a summary placeholder for the completed trip.
//   No real data rendering in this phase.
//
// TODO (Implementation Phase):
//   [ ] Read tripId from route.params: const { tripId } = route.params
//   [ ] Read currentTrip from Redux — should already be populated from TripDetailScreen
//   [ ] Display real trip name, dates, and final member count
//   [ ] Add a trip summary stats block (total distance, duration, member count)
//   [ ] Add a "View Trip History" button that navigates to a past trips filtered list
//   [ ] Prevent back navigation to the live trip screens once trip is ended
//       Use navigation.reset() to clear the stack back to TripsHome
//
// SOCKET.IO NOTE:
//   [ ] This screen is the landing target when I3's socket fires trip_ended event
//       from TripDetailScreen: socket.on('trip_ended', () => navigation.navigate('TripEnded'))
//   [ ] No socket listeners needed inside this screen itself
//   [ ] Coordinate with I3 to confirm the trip_ended event payload shape

import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';

export default function TripEndedScreen({ route, navigation }) {

  // TODO: const { tripId } = route.params || {};
  // TODO: Read currentTrip summary data from Redux for display

  return (
    <View style={styles.container}>

      <Text style={styles.title}>Trip Ended Screen</Text>
      <Text style={styles.subtitle}>[ Trip summary will render here ]</Text>

      {/* TODO: Replace with real currentTrip.name */}
      <Text style={styles.placeholder}>[ Trip name ]</Text>

      {/* TODO: Replace with real trip dates */}
      <Text style={styles.placeholder}>[ Trip dates ]</Text>

      {/* TODO: Replace with real final member count */}
      <Text style={styles.placeholder}>[ Final member count ]</Text>

      {/* TODO: Replace with real trip summary stats block */}
      <Text style={styles.placeholder}>[ Trip summary stats ]</Text>

      {/* TODO: Replace with navigation.reset() to clear stack back to TripsHome */}
      <Button
        title="Back to Trips"
        onPress={() => navigation.navigate('TripsHome')}
      />

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  placeholder: {
    fontSize: 12,
    marginBottom: 12,
  },
});
