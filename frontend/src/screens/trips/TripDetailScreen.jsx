// src/screens/trips/TripDetailScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: Structural Wireframe / Bare-Minimum Placeholder
//
// PURPOSE:
//   Main trip view screen. Displays trip metadata, QR invite block,
//   share link button, and navigation entry points to member tracking.
//   No QR rendering, no clipboard, no Share API in this phase.
//
// TODO (Implementation Phase):
//   [ ] Read tripId from route.params: const { tripId } = route.params
//   [ ] Import and dispatch fetchTripDetails(tripId) on mount via useEffect
//   [ ] Read currentTrip, loading, error from Redux via useSelector
//   [ ] Dispatch clearCurrentTrip on screen unmount (useEffect cleanup)
//   [ ] Replace metadata placeholders with real trip fields from currentTrip
//   [ ] Add QR code block: import QRCode from 'react-native-qrcode-svg'
//       value={`tripshare://join/${currentTrip.invite_token}`}
//   [ ] Wire Copy Link: Clipboard.setString(inviteLink)
//   [ ] Wire Share Link: Share.share({ message: inviteLink })
//   [ ] Show loading spinner when loading === true && currentTrip === null
//   [ ] Show retry button when error !== null && currentTrip === null
//
// SOCKET.IO HOOK POINT (for I3):
//   [ ] After currentTrip loads, emit room join:
//       socket.emit('join_trip_room', { trip_id: currentTrip.id })
//   [ ] Listen for member_joined, member_left → dispatch updateTripMembers
//   [ ] Listen for trip_ended → navigation.navigate('TripEnded')
//   [ ] Clean up all listeners on unmount
//   [ ] Agreed room name: trip_{tripId} — confirm with I3 before implementing

import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';

export default function TripDetailScreen({ route, navigation }) {

  // TODO: const { tripId } = route.params;
  // TODO: dispatch(fetchTripDetails(tripId)) inside useEffect on mount
  // TODO: return () => dispatch(clearCurrentTrip()) on unmount

  return (
    <View style={styles.container}>

      <Text style={styles.title}>Trip Detail Screen</Text>
      <Text style={styles.subtitle}>[ Trip metadata will render here ]</Text>

      {/* TODO: Replace with currentTrip.name from Redux */}
      <Text style={styles.placeholder}>[ Trip name ]</Text>

      {/* TODO: Replace with currentTrip.start_date and end_date */}
      <Text style={styles.placeholder}>[ Start date → End date ]</Text>

      {/* TODO: Replace with currentTrip.is_private label */}
      <Text style={styles.placeholder}>[ Privacy status ]</Text>

      {/* TODO: Replace with currentTrip.creator.username */}
      <Text style={styles.placeholder}>[ Organiser name ]</Text>

      {/* ── QR Invite Block ─────────────────────────────────────────────── */}
      {/* TODO: Replace with QRCode component from react-native-qrcode-svg  */}
      {/* value={`tripshare://join/${currentTrip.invite_token}`}            */}
      <Text style={styles.placeholder}>[ QR code block ]</Text>

      {/* TODO: Wire to Clipboard.setString(`tripshare://join/${invite_token}`) */}
      <Text style={styles.placeholder}>[ Copy link button ]</Text>

      {/* TODO: Wire to Share.share({ message: inviteLink }) */}
      <Button
        title="Share Invite Link"
        onPress={() => {
          // TODO: Replace with Share.share({ message: inviteLink })
          console.log('Share invite pressed — wireframe action');
        }}
      />

      {/* Navigation: routes to combined Members + Location screen */}
      <Button
        title="View Members & Location"
        onPress={() => navigation.navigate('MembersLocation', { tripId: undefined })}
      />

      {/* Navigation: routes to I3's live map screen */}
      {/* TODO: Confirm 'Map' screen name with I3 before implementation */}
      <Button
        title="Open Live Map"
        onPress={() => navigation.navigate('Map', { tripId: undefined })}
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
