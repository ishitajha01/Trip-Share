// src/screens/trips/CreateTripScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: Structural Wireframe / Bare-Minimum Placeholder
//
// PURPOSE:
//   Form screen for creating a new trip.
//   All input fields are text placeholders only.
//   No validation, no Redux, no API calls in this phase.
//
// TODO (Implementation Phase):
//   [ ] Add local useState for: name, description, start_date, end_date, is_private
//   [ ] Import and dispatch createTrip thunk from ../../store/tripSlice
//   [ ] Replace placeholder text with real TextInput components
//   [ ] Replace date placeholders with DateTimePicker modal triggers
//   [ ] Replace toggle placeholder with a Switch component for is_private
//   [ ] Add client-side validation: required fields, date format, end >= start
//   [ ] Read loading + error from Redux — show ActivityIndicator and error banner
//   [ ] On createTrip.fulfilled — navigate back to TripsHome

import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';

export default function CreateTripScreen({ navigation }) {
  return (
    <View style={styles.container}>

      <Text style={styles.title}>Create Trip Screen</Text>
      <Text style={styles.subtitle}>[ Trip creation form will render here ]</Text>

      {/* TODO: Replace with TextInput — trip name (required) */}
      <Text style={styles.placeholder}>[ Name input ]</Text>

      {/* TODO: Replace with multiline TextInput — trip description (optional) */}
      <Text style={styles.placeholder}>[ Description input ]</Text>

      {/* TODO: Replace with TouchableOpacity triggering DateTimePicker modal */}
      <Text style={styles.placeholder}>[ Start date picker ]</Text>

      {/* TODO: Replace with TouchableOpacity triggering DateTimePicker modal */}
      <Text style={styles.placeholder}>[ End date picker ]</Text>

      {/* TODO: Replace with Switch component bound to isPrivate state */}
      <Text style={styles.placeholder}>[ Private trip toggle ]</Text>

      {/* TODO: Replace onPress with validation + dispatch(createTrip(...)) */}
      <Button
        title="Create Trip"
        onPress={() => navigation.navigate('TripsHome')}
      />

      <Button
        title="Back"
        onPress={() => navigation.goBack()}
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
