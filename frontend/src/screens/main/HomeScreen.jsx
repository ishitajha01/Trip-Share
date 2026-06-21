// src/screens/main/HomeScreen.jsx
// SCAFFOLD - Intern 2 (I2) - Trips & Invite Domain
// Phase: Initial Wireframe / Structural Placeholder
//
// PURPOSE:
//   Home dashboard screen. Entry point for the Trips domain.
//   Displays a placeholder trip list and a button to navigate
//   to the Create Trip screen.
//
// TODO (Implementation Phase):
//   - Import and dispatch fetchTrips thunk from ../../store/tripSlice
//   - Read trips, loading, and error state from Redux via useSelector
//   - Replace placeholder list with a FlatList of real TripCard components
//   - Add RefreshControl for pull-to-refresh behaviour
//   - Wire up Socket.IO subscription for live trips_updated room events

import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';

export default function HomeScreen({ navigation }) {
  return (
    <View style={styles.container}>

      <Text style={styles.title}>Home Screen</Text>
      <Text style={styles.subtitle}>[ Trip list will render here ]</Text>

      {/* TODO: Replace with real TripCard FlatList once fetchTrips thunk is wired */}
      <Text style={styles.placeholder}>-- No trips loaded yet --</Text>

      {/* Navigation: routes into the Trips tab stack to CreateTripScreen */}
      {/* TODO: Confirm nested navigator name with I4 before final integration */}
      <Button
        title="+ Create New Trip"
        onPress={() => navigation.navigate('Trips', {
          screen: 'CreateTrip',
          initial: false
        })}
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
    marginBottom: 24,
  },
});
