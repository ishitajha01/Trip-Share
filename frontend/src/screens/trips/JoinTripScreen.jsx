// src/screens/trips/JoinTripScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: Structural Wireframe / Bare-Minimum Placeholder
//
// PURPOSE:
//   Landing screen for shared invite links and QR scan results.
//   Intercepts an inviteToken from navigation params and presents
//   a join confirmation gateway. No token parsing in this phase.
//
// TODO (Implementation Phase):
//   [ ] Read inviteToken from route.params: const { inviteToken } = route.params || {}
//   [ ] Add no-token guard — render error state + Back button if inviteToken is undefined
//   [ ] Import and dispatch joinTrip(inviteToken) thunk from ../../store/tripSlice
//   [ ] Read loading + error from Redux via useSelector
//   [ ] Display real inviteToken preview value from route.params
//   [ ] On joinTrip.fulfilled — navigation.replace('TripDetail', { tripId: currentTrip.id })
//   [ ] On joinTrip.rejected — Alert.alert with backend error message
//
// DEEP LINK NOTE:
//   [ ] Deep link URL format: tripshare://join/<inviteToken>
//   [ ] Deep link routing config belongs in app.json + RootNavigator.jsx (I4's domain)
//   [ ] Coordinate with I4 to confirm the linking config passes inviteToken
//       as a route.param into this screen correctly
//
// SOCKET.IO HOOK POINT (for I3):
//   [ ] After joinTrip.fulfilled, emit room join event:
//       socket.emit('join_trip_room', { trip_id: action.payload.trip.id })
//   [ ] Coordinate room naming convention with I3 before implementation

import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';

export default function JoinTripScreen({ route, navigation }) {

  // TODO: const { inviteToken } = route.params || {};
  // TODO: Add no-token guard here — show error state if inviteToken is undefined

  return (
    <View style={styles.container}>

      <Text style={styles.title}>Join Trip Preview Gateway</Text>
      <Text style={styles.subtitle}>[ Invite confirmation will render here ]</Text>

      {/* TODO: Replace with real inviteToken value from route.params */}
      <Text style={styles.placeholder}>[ Invite token preview ]</Text>

      {/* TODO: Replace with real trip name + dates fetched from joinTrip response */}
      <Text style={styles.placeholder}>[ Trip name preview ]</Text>
      <Text style={styles.placeholder}>[ Trip date preview ]</Text>

      {/* TODO: Replace onPress with dispatch(joinTrip(inviteToken)) */}
      {/* TODO: On success — navigation.replace('TripDetail', { tripId }) */}
      <Button
        title="Accept Invite Wireframe Action"
        onPress={() => {
          // TODO: Replace with real joinTrip dispatch
          console.log('Accept invite pressed — wireframe action');
          navigation.navigate('TripDetail', { tripId: undefined });
        }}
      />

      <Button
        title="Decline"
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
