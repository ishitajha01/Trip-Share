// src/screens/trips/MembersLocationScreen.jsx
// UNIFIED — Intern 2 (I2) + Intern 3 (I3) | Shared Consolidated Screen
//
// ── MERGE RESOLUTION NOTES ────────────────────────────────────────────────────
//
//   CONFLICT ORIGIN:
//     I2's stash (roster refactor, SafeAreaView, FlatList, full StyleSheet)
//     clashed with I3's upstream (tripId guard, socket defect fix, tracking
//     lifecycle, bare-scaffold JSX). Both sides modified imports, useEffect,
//     the JSX return block, and StyleSheet simultaneously.
//
//   WHY "ACCEPT BOTH CHANGES" WOULD HAVE BROKEN THE FILE:
//     1. Duplicate import declarations  → Metro bundler crash before boot
//     2. Two useEffect blocks on [tripId]  → double socket connect, reconnect loop
//     3. Two JSX return statements  → hard syntax error, app won't parse
//     4. Duplicate StyleSheet keys (memberRow, memberName)  → silent shadowing
//
//   RESOLUTION STRATEGY:
//     - ONE imports block  (union of both sides, deduped)
//     - ONE useEffect  (I3's tripId guard + I3's tracking stubs as outer gate;
//       I2's presence listener stubs inserted in the SAFE ZONE below the guard)
//     - ONE JSX return tree  (I2's full polished layout: header → map canvas
//       → tabs → FlatList; I3's map placeholder preserved in the MAP SECTION)
//     - ONE StyleSheet  (I2's full stylesheet wins as the base; I3's additions
//       appended at the bottom under their own comment block)
//
// ── INTERN BOUNDARY CONTRACT ──────────────────────────────────────────────────
//
//   I2 owns:
//     - Member Roster List section (SECTION 1, below MAP SECTION)
//     - Online status indicators (is_online dot, pulse dot)
//     - member_presence_update socket listener + updateMemberPresence dispatch
//     - tripId guard and no-tripId error/loading state
//     - Header, tab bar, footer / invite button
//
//   I3 owns:
//     - MAP SECTION canvas (clearly marked below)
//     - location_update socket listener + updateMemberLocation dispatch
//     - startLocationTracking / stopLocationTracking calls
//     - connectSocket / disconnectSocket calls
//
//   I3 INTEGRATION RULE (non-negotiable):
//     All socket.emit(), startLocationTracking(), and connectSocket() calls
//     MUST appear AFTER the tripId guard in the useEffect below.
//     Placing them before the guard re-introduces the infinite reconnection loop.
//
// ── SOCKET.IO HOOK POINTS (both interns) ─────────────────────────────────────
//
//   I2  — member presence:
//     socket.on('member_presence_update', ({ userId, is_online }) =>
//       dispatch(updateMemberPresence({ userId, is_online })))
//
//   I3  — member location:
//     socket.on('location_update', ({ userId, latitude, longitude }) =>
//       dispatch(updateMemberLocation({ userId, latitude, longitude })))
//
//   Agreed room name:  trip_{tripId}
//   Confirm this convention with I3 before uncommenting any socket code.
//
// ── TODO — I2 Implementation Phase ───────────────────────────────────────────
//   [ ] Replace MOCK_MEMBERS with:
//         useSelector(state => state.trips.currentTrip?.trip_members ?? [])
//   [ ] Replace currentTrip fallback with real Redux selector
//   [ ] Drive is_online dot from member_presence_update socket event
//   [ ] Show real member count from currentTrip.member_count
//   [ ] Coordinate with I1 on User model field names: username, email, is_online
//
// ── TODO — I3 Implementation Phase ───────────────────────────────────────────
//   [ ] Replace MAP SECTION placeholder with real MapLibre / react-native-maps
//   [ ] Wire location_update events to map pin positions
//   [ ] Uncomment startLocationTracking(tripId) AFTER the tripId guard
//   [ ] Uncomment connectSocket(tripId) AFTER the tripId guard

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  StatusBar,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
// ✅ SafeAreaView: react-native-safe-area-context (not deprecated RN built-in)
import { SafeAreaView } from 'react-native-safe-area-context';
// ── Redux — selectors only (dispatch added at component scope when socket listeners activate) ──
import { useSelector } from 'react-redux';

// ── Redux actions ─────────────────────────────────────────────────────────────
// updateMemberPresence → I2 dispatches on member_presence_update socket event
// updateMemberLocation → I3 dispatches on location_update socket event
import {
  updateMemberPresence,
  updateMemberLocation,
} from '../../store/tripSlice';

// ── Socket + location service imports (I3 — uncomment when wiring) ────────────
// I3: Replace the paths below with the actual location of your services.
// All four functions must be imported before uncommenting the useEffect stubs.
// A missing export will throw ReferenceError at runtime — confirm export names
// match exactly before enabling.
//
// import {
//   connectSocket,
//   disconnectSocket,
// } from '../../services/socketService';
//
// import {
//   startLocationTracking,
//   stopLocationTracking,
// } from '../../services/locationService';

// ── Static mock data ──────────────────────────────────────────────────────────
// TODO (I2): Remove once useSelector returns real currentTrip.trip_members
// Expected TripMember serializer shape:
//   { id, user: { id, username, email }, role, joined_at, is_online }
const MOCK_MEMBERS = [
  { id: '1', username: 'member_one',   role: 'organiser', is_online: true,  location: 'Your location',    timeAgo: 'now' },
  { id: '2', username: 'member_two',   role: 'member',    is_online: true,  location: 'Marina Beach',     timeAgo: '2m' },
  { id: '3', username: 'member_three', role: 'member',    is_online: false, location: 'Last seen 1h ago', timeAgo: '1h' },
];

// TODO (I2): Remove once currentTrip is reliably in Redux via fetchTripDetails
const MOCK_TRIP_DETAILS = {
  name: 'Trip Name',
  onlineCount: 2,
};

// ── Avatar helpers ────────────────────────────────────────────────────────────
const AVATAR_COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#F97316', '#F43F5E', '#06B6D4'];
const avatarColor = (id) => AVATAR_COLORS[parseInt(id, 10) % AVATAR_COLORS.length];
const getInitials = (name = '') =>
  name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

// ── MemberRow ─────────────────────────────────────────────────────────────────
// TODO (I2): Drive is_online from member_presence_update socket event
// TODO (I2): Replace location/timeAgo with real data from Redux location state
const MemberRow = ({ member, isFirst }) => (
  <View style={[styles.memberRow, !isFirst && styles.memberRowBorder]}>

    {/* Avatar */}
    <View style={styles.avatarWrapper}>
      {member.avatar ? (
        <Image source={{ uri: member.avatar }} style={styles.avatarImage} />
      ) : (
        <View style={[styles.avatarCircle, { backgroundColor: avatarColor(member.id) }]}>
          <Text style={styles.avatarInitials}>{getInitials(member.username)}</Text>
        </View>
      )}
      {/* Online presence dot — driven by is_online boolean */}
      <View style={[styles.onlineDot, { backgroundColor: member.is_online ? '#22C55E' : '#9CA3AF' }]} />
    </View>

    {/* Name + location */}
    <View style={styles.memberInfo}>
      <Text style={styles.memberName}>{member.username}</Text>
      <Text
        style={[styles.memberLocation, member.id === '1' ? styles.memberLocationSelf : styles.memberLocationOther]}
        numberOfLines={1}
      >
        {member.location}
      </Text>
    </View>

    {/* Time ago + pulse dot */}
    <View style={styles.timeWrapper}>
      <Text style={styles.timeAgo}>{member.timeAgo}</Text>
      <View style={[styles.pulseDot, { backgroundColor: member.is_online ? '#22C55E' : '#D1D5DB' }]} />
    </View>

  </View>
);

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function MembersLocationScreen({ route, navigation }) {

  // ── Tab state ─────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState('members');

  // ── tripId extraction ─────────────────────────────────────────────────────
  // Passed from TripDetailScreen: navigation.navigate('MembersLocation', { tripId })
  // Defaulting to null explicitly so the guard below evaluates cleanly.
  const tripId = route.params?.tripId ?? null;
  // NOTE: socket auth token is NOT extracted from route.params.
  // It is read from Redux state.auth.token via client.js's setTokenProvider,
  // which is already wired in App.jsx. Do not pass the token through navigation
  // params — that would expose it in the navigation state and bypass the
  // centralised auth client.

  // ── Redux selectors ───────────────────────────────────────────────────────
  // Optional chaining kept as belt-and-suspenders in case the store
  // hydrates after the component mounts. state.trips is guaranteed to exist
  // since tripReducer is registered in store/index.js.
  //
  // TODO (I2): Remove MOCK_MEMBERS fallback once currentTrip.trip_members
  //   is populated in Redux by fetchTripDetails(tripId).
  // TODO (I2): Remove MOCK_TRIP_DETAILS fallback once currentTrip is in Redux.
  const tripMembers = useSelector((state) => state.trips?.currentTrip?.trip_members) ?? MOCK_MEMBERS;
  const currentTrip = useSelector((state) => state.trips?.currentTrip) ?? MOCK_TRIP_DETAILS;

  // ── Unified Socket + Tracking useEffect ───────────────────────────────────
  //
  // IMPORTANT: When you uncomment the first dispatch() call below, also add
  //   const dispatch = useDispatch();
  // at component scope (above the selectors), NOT inside this effect.
  // Hooks cannot be called inside useEffect — that comment was incorrect.
  //
  // CRITICAL RULE for both I2 and I3:
  //   No socket.emit(), startLocationTracking(), or connectSocket() call
  //   may appear BEFORE the if (!tripId) guard below.
  //   The cleanup function MUST always be returned regardless of guard outcome.
  useEffect(() => {

    // ── GUARD: abort if tripId is not a valid string ───────────────────────
    // Covers: undefined (store not hydrated), null (missing route param),
    // empty string (malformed navigation call).
    if (!tripId) {
      console.warn(
        '[MembersLocationScreen] useEffect aborted — tripId is',
        tripId,
        '| Ensure navigation.navigate("MembersLocation", { tripId }) is called',
        'with a valid, non-null tripId from TripDetailScreen or TripsScreen.'
      );
      // No-op cleanup — satisfies React hook contract without side effects.
      return () => {};
    }

    // ── SAFE ZONE: tripId is confirmed valid beyond this line ──────────────
    console.log('[MembersLocationScreen] Initialising for tripId:', tripId);

    // ── I2: Socket room join + member presence listener ────────────────────
    // Uncomment when socket service is wired. Coordinate room name with I3.
    //
    // socket.emit('join_trip_room', { trip_id: tripId });
    //
    // socket.on('member_presence_update', ({ userId, is_online }) => {
    //   dispatch(updateMemberPresence({ userId, is_online }));
    // });

    // ── I3: Location tracking + map socket listener ────────────────────────
    // I3 places startLocationTracking and connectSocket HERE, after the guard.
    // These stubs are intentionally kept so I3 can uncomment in-place.
    //
    // startLocationTracking(tripId);
    // const socketInstance = connectSocket(tripId, token);
    //
    // socket.on('location_update', ({ userId, latitude, longitude }) => {
    //   dispatch(updateMemberLocation({ userId, latitude, longitude }));
    // });

    // ── Cleanup: remove all listeners + leave room on unmount ────────────
    return () => {
      // socket.emit('leave_trip_room', { trip_id: tripId });
      // socket.off('member_presence_update');
      // socket.off('location_update');
      // stopLocationTracking();
      // disconnectSocket();
    };

  }, [tripId]); // Re-runs only when tripId changes (handles deep-link navigation

  // ── No-tripId loading/error gate ─────────────────────────────────────────
  // Visual counterpart to the socket guard above. If the screen is reached
  // without a valid tripId, show a loading indicator rather than an empty
  // or broken layout. Navigation from TripDetailScreen always provides tripId,
  // so this state should only appear in dev when navigating without params.
  if (!tripId) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>
            Select or create a trip to view members and the live tracking map.
          </Text>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backBtnText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerBackBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.headerBackChevron}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTitleBlock}>
          {/* TODO (I2): currentTrip.name from Redux selector */}
          <Text style={styles.headerTripName}>{currentTrip.name}</Text>
          {/* TODO (I2): real online count from Redux selector */}
          <Text style={styles.headerOnlineCount}>{currentTrip.onlineCount} Members Online</Text>
        </View>

        <TouchableOpacity style={styles.headerIconBtn}>
          <Text style={styles.headerSettingsIcon}>⚙</Text>
        </TouchableOpacity>
      </View>

      {/* ══════════════════════════════════════════════════════════════════════
          ── MAP SECTION (I3 Domain) ──────────────────────────────────────────
          ══════════════════════════════════════════════════════════════════════
          I3: Replace the placeholder View below with your real MapLibre /
          react-native-maps component.
            - Wire location_update socket events via the useEffect above.
            - Render member avatar pins at their lat/lng coordinates.
            - The container is 256px tall — adjust styles.mapContainer if needed.
            - Do NOT add socket.emit() or startLocationTracking() calls here —
              they must stay inside the useEffect above, after the tripId guard.
            - Do NOT modify anything outside this clearly marked region.
          ══════════════════════════════════════════════════════════════════════ */}
      <View style={styles.mapContainer}>

        {/* ── TODO (I3): Replace this entire block with your real MapView ── */}
        <View style={styles.mapPlaceholder}>
          <Text style={styles.mapPlaceholderText}>[ Map Component — I3 ]</Text>
          <Text style={styles.mapPlaceholderSubtext}>[ Member location pins render here ]</Text>
          {/* DEV ONLY: shows the resolved tripId for socket wiring verification */}
          {__DEV__ && (
            <Text style={styles.tripIdDebug}>tripId: {tripId}</Text>
          )}
        </View>
        {/* ── END MAP SECTION ─────────────────────────────────────────────── */}

      </View>

      {/* ── Segmented Tabs ─────────────────────────────────────────────────── */}
      <View style={styles.tabBar}>
        {['members', 'activity'].map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={styles.tabItem}
          >
            <Text style={activeTab === tab ? styles.tabLabelActive : styles.tabLabelInactive}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
            {activeTab === tab && <View style={styles.tabUnderline} />}
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Tab Body ───────────────────────────────────────────────────────── */}
      <View style={styles.tabBody}>

        {/* ── SECTION 1: Member Roster List (I2 Domain) ──────────────────── */}
        {activeTab === 'members' && (
          <FlatList
            // TODO (I2): replace tripMembers with real Redux selector data
            data={tripMembers}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item, index }) => (
              <MemberRow member={item} isFirst={index === 0} />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        )}

        {/* ── SECTION 2: Activity Tab (placeholder) ─────────────────────── */}
        {activeTab === 'activity' && (
          <View style={styles.activityPlaceholder}>
            <Text style={styles.activityPlaceholderText}>
              [ Activity feed renders here ]
            </Text>
          </View>
        )}

      </View>

      {/* ── Footer: Invite More Members ─────────────────────────────────────── */}
      {/* TODO (I2): Wire onPress to your invite / share-link flow */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.inviteButton} activeOpacity={0.85}>
          <Text style={styles.inviteButtonText}>Invite More Members</Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

// ── StyleSheet ────────────────────────────────────────────────────────────────
// Resolved from both sides:
//   - I2's full polished stylesheet is the base (wins on conflicting keys)
//   - I3's additions (loadingContainer, loadingText, tripIdDebug, backBtn,
//     backBtnText) appended at the bottom under their own comment block.
//   - Duplicate keys from I3's side (memberRow, memberName, placeholder)
//     are dropped — I2's definitions are richer and cover the same elements.
const styles = StyleSheet.create({

  // ── Screen ────────────────────────────────────────────────────────────────
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  // ── Header ────────────────────────────────────────────────────────────────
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

  // ── Map section ───────────────────────────────────────────────────────────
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

  // ── Tab bar ───────────────────────────────────────────────────────────────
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

  // ── Tab body ──────────────────────────────────────────────────────────────
  tabBody: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  activityPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityPlaceholderText: {
    fontSize: 14,
    color: '#9CA3AF',
  },

  // ── Member rows ───────────────────────────────────────────────────────────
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

  // ── Avatar ────────────────────────────────────────────────────────────────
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

  // ── Member info ───────────────────────────────────────────────────────────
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

  // ── Time + pulse ──────────────────────────────────────────────────────────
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

  // ── Footer ────────────────────────────────────────────────────────────────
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

  // ── I3 additions — no-tripId / loading states ─────────────────────────────
  // These originated in I3's stash. Kept as-is — they are only rendered
  // when tripId is null/undefined (dev navigation without params).
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  loadingText: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
    marginBottom: 24,
  },
  backBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },

  // ── Debug label (DEV only — guarded by __DEV__ in JSX) ───────────────────
  tripIdDebug: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 6,
    fontStyle: 'italic',
  },
});
