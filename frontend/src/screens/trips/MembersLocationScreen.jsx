// src/screens/trips/MembersLocationScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: Structural Wireframe / Bare-Minimum Placeholder
//
// PURPOSE:
//   COMBINED SCREEN — replaces the previously separate MembersListScreen.
//   This single screen handles two responsibilities:
//     1. Member Roster List — who is in the trip, their role, online status
//     2. Live Location Tracking — map view showing member positions in real time
//
//   In the scaffolding phase both sections are text placeholders only.
//   Static mock member rows represent future real data from Redux.
//
// INTERN BOUNDARY NOTE:
//   - I2 owns the member roster list section (roles, online indicators)
//   - I3 owns the live map tracking section (location pins, map component)
//   - I3 should implement their map block inside the clearly marked
//     MAP SECTION region below without touching the roster section above it
//
// TODO — Member Roster Section (I2 Implementation Phase):
//   [ ] Read tripId from route.params
//   [ ] Read currentTrip.trip_members from Redux via useSelector
//   [ ] Replace MOCK_MEMBERS with real member data from Redux
//   [ ] Replace online status placeholder with a real green/grey dot indicator
//       driven by is_online boolean from I3's socket presence events
//   [ ] Coordinate with I1 on User model field names: username, email, is_online
//
// TODO — Live Map Section (I3 Implementation Phase):
//   [ ] Replace map placeholder block with real map component
//   [ ] Wire member location pins from Socket.IO location_update events
//   [ ] Coordinate with I2 on shared tripId param and Redux state shape
//
// SOCKET.IO HOOK POINTS:
//   [ ] I2 — member presence (online indicators):
//       socket.on('member_presence_update', ({ userId, is_online }) => ...)
//       Dispatch to: updateMemberPresence action in tripSlice
//
//   [ ] I3 — member location tracking (map pins):
//       socket.on('location_update', ({ userId, latitude, longitude }) => ...)
//       Dispatch to: I3's mapSlice or equivalent
//
//   Agreed room name with I3: trip_{tripId}
//   Confirm this convention before either intern starts implementation

import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';

// ── Static mock member data ───────────────────────────────────────────────────
// TODO: Replace with real currentTrip.trip_members array from Redux
// Expected shape from TripMember serializer:
// { id, user: { id, username, email }, role, joined_at, is_online }
const MOCK_MEMBERS = [
  { id: '1', username: 'member_one',   role: 'organiser' },
  { id: '2', username: 'member_two',   role: 'member'    },
  { id: '3', username: 'member_three', role: 'member'    },
];

// ── Member row placeholder ────────────────────────────────────────────────────
// TODO (I2): Replace with styled MemberRow component in implementation phase
// TODO (I3): Wire is_online value from member_presence_update socket event
const MemberRowPlaceholder = ({ member }) => (
  <View style={styles.memberRow}>
    <Text style={styles.memberName}>{member.username}</Text>
    <Text style={styles.memberRole}>[ {member.role} ]</Text>
    {/* TODO: Replace with real green dot when is_online === true */}
    {/* TODO: Replace with grey dot when is_online === false */}
    <Text style={styles.onlinePlaceholder}>[ online status ]</Text>
  </View>
);

export default function MembersLocationScreen({ route, navigation }) {

  // TODO: const { tripId } = route.params || {};

  // TODO (I2): On mount, ensure fetchTripDetails(tripId) has populated
  // Redux currentTrip.trip_members. Dispatch as safety fallback if needed.

  // TODO (I2 + I3): Socket.IO room join on mount:
  // useEffect(() => {
  //   socket.emit('join_trip_room', { trip_id: tripId });
  //
  //   // I2 handles this event — member roster online indicators
  //   socket.on('member_presence_update', (payload) => {
  //     dispatch(updateMemberPresence(payload));
  //   });
  //
  //   // I3 handles this event — live map pin positions
  //   socket.on('location_update', (payload) => {
  //     dispatch(updateMemberLocation(payload));
  //   });
  //
  //   return () => {
  //     socket.emit('leave_trip_room', { trip_id: tripId });
  //     socket.off('member_presence_update');
  //     socket.off('location_update');
  //   };
  // }, [tripId]);

  return (
    <View style={styles.container}>

      <Text style={styles.title}>Members & Location Screen</Text>

      {/* ── SECTION 1: Member Roster List (I2 Domain) ──────────────────── */}
      <Text style={styles.sectionLabel}>[ Member Roster ]</Text>

      {/* TODO (I2): Replace MOCK_MEMBERS with currentTrip.trip_members from Redux */}
      {MOCK_MEMBERS.map((member) => (
        <MemberRowPlaceholder key={member.id} member={member} />
      ))}

      {/* TODO (I2): Show real member count from currentTrip.member_count */}
      <Text style={styles.placeholder}>[ Member count ]</Text>

      {/* ── SECTION 2: Live Map Tracking (I3 Domain) ───────────────────── */}
      {/* TODO (I3): Replace this entire block with your real map component */}
      {/* TODO (I3): Wire location_update socket events to map pin positions */}
      <Text style={styles.sectionLabel}>[ Live Map Tracking ]</Text>
      <Text style={styles.placeholder}>[ Map component renders here ]</Text>
      <Text style={styles.placeholder}>[ Member location pins render here ]</Text>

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
  sectionLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  memberRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  memberName: {
    fontSize: 13,
    marginRight: 8,
  },
  memberRole: {
    fontSize: 12,
    marginRight: 8,
  },
  onlinePlaceholder: {
    fontSize: 12,
  },
  placeholder: {
    fontSize: 12,
    marginBottom: 12,
  },
});
