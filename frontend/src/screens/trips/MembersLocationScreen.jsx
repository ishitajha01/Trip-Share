// src/screens/trips/MembersLocationScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: UI Refactor — StyleSheet (NativeWind-independent, guaranteed render)
//
// PURPOSE:
//   COMBINED SCREEN — replaces the previously separate MembersListScreen.
//   This single screen handles two responsibilities:
//     1. Member Roster List — who is in the trip, their role, online status
//     2. Live Location Tracking — map view showing member positions in real time
//
// INTERN BOUNDARY NOTE:
//   - I2 owns the member roster list section (roles, online indicators)
//   - I3 owns the live map tracking section (location pins, map component)
//   - I3 should implement their map block inside the clearly marked
//     ── MAP SECTION ── region below without touching the roster section above it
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

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
} from 'react-native';

// ── Milestone 3: Redux selector stub ─────────────────────────────────────────
// useSelector is imported and structured as real Redux reads.
// Fixture values serve as fallbacks until the Redux slice is populated.
// SWAP CHECKLIST:
//   [ ] Remove '|| MOCK_LOCATION_MEMBERS' once currentTrip.trip_members is
//       populated in Redux by fetchTripDetails(tripId)
//   [ ] Remove '|| MOCK_TRIP_DETAILS' once currentTrip is in Redux slice
//   [ ] Remove fixture imports once both selectors return real data
import { useSelector } from 'react-redux';
import {
  MOCK_LOCATION_MEMBERS,
  MOCK_TRIP_DETAILS,
} from '../../fixtures/tripFixtures';

// ── Avatar initials helper ────────────────────────────────────────────────────
const getInitials = (name = '') =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

// ── Avatar colour palette (deterministic by member id) ───────────────────────
const AVATAR_HEX_COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#F97316', '#F43F5E', '#06B6D4'];
const avatarColor = (id) => AVATAR_HEX_COLORS[parseInt(id, 10) % AVATAR_HEX_COLORS.length];

// ── Member Row Component ──────────────────────────────────────────────────────
// TODO (I2): Wire is_online from member_presence_update socket event
// TODO (I2): Replace mock location/timeAgo with real data from Redux
const MemberRow = ({ member, isFirst }) => (
  <View style={[styles.memberRow, !isFirst && styles.memberRowBorder]}>

    {/* Avatar container */}
    <View style={styles.avatarWrapper}>
      {member.avatar ? (
        <Image source={{ uri: member.avatar }} style={styles.avatarImage} />
      ) : (
        <View style={[styles.avatarCircle, { backgroundColor: avatarColor(member.id) }]}>
          <Text style={styles.avatarInitials}>{getInitials(member.username)}</Text>
        </View>
      )}

      {/* TODO (I2): Drive this dot from is_online boolean via Redux */}
      {/* Green dot = online, Grey dot = offline */}
      <View
        style={[
          styles.onlineDot,
          { backgroundColor: member.is_online ? '#22C55E' : '#9CA3AF' },
        ]}
      />
    </View>

    {/* Name + location subtext */}
    <View style={styles.memberInfo}>
      <Text style={styles.memberName}>{member.username}</Text>
      {/* TODO (I2): Replace with real location from Redux location state */}
      <Text
        style={[
          styles.memberLocation,
          member.id === '1' ? styles.memberLocationSelf : styles.memberLocationOther,
        ]}
        numberOfLines={1}
      >
        {member.location}
      </Text>
    </View>

    {/* Time ago + pulse dot */}
    {/* TODO (I2): Compute from last_seen timestamp in Redux member state */}
    <View style={styles.timeWrapper}>
      <Text style={styles.timeAgo}>{member.timeAgo}</Text>
      {/* Online pulse dot beside timestamp */}
      <View
        style={[
          styles.pulseDot,
          { backgroundColor: member.is_online ? '#22C55E' : '#D1D5DB' },
        ]}
      />
    </View>
  </View>
);

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function MembersLocationScreen({ route, navigation }) {

  // ── Tab state — "members" | "activity" ─────────────────────────────────────
  const [activeTab, setActiveTab] = useState('members');

  // ── Milestone 2: Route parameter extraction ───────────────────────────────
  // tripId is passed from TripDetailScreen:
  //   navigation.navigate('MembersLocation', { tripId })
  const { tripId } = route.params || {};

  // ── Milestone 3: Redux selector stubs ────────────────────────────────────
  // Structured as real Redux reads. Fixture fallbacks keep the screen
  // rendering correctly before the Redux slice is populated.
  // SWAP CHECKLIST:
  //   [ ] Remove '|| MOCK_LOCATION_MEMBERS' once trip_members is in store
  //   [ ] Remove '|| MOCK_TRIP_DETAILS' once currentTrip is in store
  const tripMembers  = useSelector((state) => state.trips.currentTrip?.trip_members)  || MOCK_LOCATION_MEMBERS;
  const currentTrip  = useSelector((state) => state.trips.currentTrip)                || MOCK_TRIP_DETAILS;

  // ── Socket.IO room join on mount (I2 + I3 shared hook point) ─────────────
  useEffect(() => {
    if (!tripId) return; // Guard: no-op if tripId not yet in params

    // TODO (Next Phase): Uncomment once socket service is wired:
    // socket.emit('join_trip_room', { trip_id: tripId });
    //
    // I2 handles this event — member roster online indicators
    // socket.on('member_presence_update', (payload) => {
    //   dispatch(updateMemberPresence(payload));
    // });
    //
    // I3 handles this event — live map pin positions
    // socket.on('location_update', (payload) => {
    //   dispatch(updateMemberLocation(payload));
    // });

    console.log('[MembersLocationScreen] tripId from route.params:', tripId);

    return () => {
      // TODO (Next Phase): Uncomment cleanup once socket service is wired:
      // socket.emit('leave_trip_room', { trip_id: tripId });
      // socket.off('member_presence_update');
      // socket.off('location_update');
    };
  }, [tripId]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* ── Screen Header ──────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerBackBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.headerBackChevron}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTitleBlock}>
          {/* Milestone 3: currentTrip.name from Redux selector */}
          <Text style={styles.headerTripName}>{currentTrip.name}</Text>
          {/* Milestone 3: onlineCount from Redux selector */}
          <Text style={styles.headerOnlineCount}>{currentTrip.onlineCount} Members Online</Text>
        </View>

        {/* Settings icon — wire action as needed */}
        <TouchableOpacity style={styles.headerIconBtn}>
          <Text style={styles.headerSettingsIcon}>⚙</Text>
        </TouchableOpacity>
      </View>

      {/* ══════════════════════════════════════════════════════════════════════
          ── MAP SECTION (I3 Domain) ──────────────────────────────────────────
          ══════════════════════════════════════════════════════════════════════
          I3: Drop your real map component in place of this placeholder View.
          - Wire location_update socket events → dispatch(updateMemberLocation)
          - Render member avatar pins at their latitude/longitude coordinates
          - The container is fixed at 256px height; adjust if your map needs more
          - Do NOT modify anything above or below this clearly marked region
          ══════════════════════════════════════════════════════════════════════ */}
      <View style={styles.mapContainer}>
        {/* ── TODO (I3): Replace the block below with your real MapView ────── */}
        <View style={styles.mapPlaceholder}>
          <Text style={styles.mapPlaceholderText}>[ Map Component — I3 ]</Text>
          <Text style={styles.mapPlaceholderSubtext}>[ Member location pins render here ]</Text>
        </View>
        {/* ── END MAP SECTION ─────────────────────────────────────────────── */}
      </View>

      {/* ── Segmented Tabs ─────────────────────────────────────────────────── */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          onPress={() => setActiveTab('members')}
          style={styles.tabItem}
        >
          <Text style={activeTab === 'members' ? styles.tabLabelActive : styles.tabLabelInactive}>
            Members
          </Text>
          {activeTab === 'members' && <View style={styles.tabUnderline} />}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('activity')}
          style={styles.tabItem}
        >
          <Text style={activeTab === 'activity' ? styles.tabLabelActive : styles.tabLabelInactive}>
            Activity
          </Text>
          {activeTab === 'activity' && <View style={styles.tabUnderline} />}
        </TouchableOpacity>
      </View>

      {/* ── Tab Body ───────────────────────────────────────────────────────── */}
      <View style={styles.tabBody}>

        {/* ── SECTION 1: Member Roster List (I2 Domain) ──────────────────── */}
        {activeTab === 'members' && (
          <FlatList
            // Milestone 3: tripMembers from Redux selector (falls back to fixture)
            data={tripMembers}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <MemberRow member={item} isFirst={index === 0} />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        )}

        {/* ── SECTION 2: Activity Tab (placeholder — wire events as needed) ── */}
        {activeTab === 'activity' && (
          <View style={styles.activityPlaceholder}>
            <Text style={styles.activityPlaceholderText}>
              [ Activity feed renders here ]
            </Text>
          </View>
        )}

      </View>

      {/* ── Footer: Invite More Members Button ─────────────────────────────── */}
      {/* TODO (I2): Wire onPress to your invite / share-link flow */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.inviteButton} activeOpacity={0.85}>
          <Text style={styles.inviteButtonText}>Invite More Members</Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  // Screen
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#ffffff',
  },
  headerBackBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBackChevron: {
    fontSize: 24,
    color: '#374151',
    lineHeight: 28,
  },
  headerTitleBlock: {
    flex: 1,
    marginLeft: 8,
  },
  headerTripName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 20,
  },
  headerOnlineCount: {
    fontSize: 12,
    fontWeight: '500',
    color: '#22C55E',
    marginTop: 1,
  },
  headerIconBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSettingsIcon: {
    fontSize: 18,
    color: '#6B7280',
  },

  // Map section
  mapContainer: {
    height: 256,
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
  },
  mapPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
  },
  mapPlaceholderText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  mapPlaceholderSubtext: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 4,
  },

  // Tab bar
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
  },
  tabItem: {
    marginRight: 24,
    paddingTop: 12,
    paddingBottom: 12,
    position: 'relative',
  },
  tabLabelActive: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563EB',
  },
  tabLabelInactive: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#2563EB',
    borderRadius: 999,
  },

  // Tab body
  tabBody: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  // Activity placeholder
  activityPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityPlaceholderText: {
    fontSize: 14,
    color: '#9CA3AF',
  },

  // Member rows
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  memberRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },

  // Avatar
  avatarWrapper: {
    position: 'relative',
    marginRight: 12,
  },
  avatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#ffffff',
  },

  // Member info
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 18,
  },
  memberLocation: {
    fontSize: 12,
    marginTop: 2,
  },
  memberLocationSelf: {
    color: '#3B82F6',
    fontWeight: '500',
  },
  memberLocationOther: {
    color: '#9CA3AF',
  },

  // Time + pulse
  timeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeAgo: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 32,
    paddingTop: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  inviteButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
