// src/screens/trips/JoinTripScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: Milestone 2 — Dynamic Route Parameters & Token Guard
//
// PURPOSE:
//   Landing screen for shared invite links and QR scan results.
//   Reads inviteCode from route.params and displays a guard error card
//   if no token is present. Ready for joinTrip thunk integration.
//
// TODO (Next Phase — Redux Integration):
//   [ ] Import and dispatch joinTrip(inviteCode) thunk from ../../store/tripSlice
//   [ ] Read loading + error from Redux via useSelector
//   [ ] On joinTrip.fulfilled — navigation.replace('TripDetail', { tripId: currentTrip.id })
//   [ ] On joinTrip.rejected — display error from Redux error state (not Alert)
//
// DEEP LINK NOTE:
//   [ ] Deep link URL format: tripshare://join/<inviteCode>
//   [ ] Deep link routing config belongs in app.json + RootNavigator.jsx (I4's domain)
//   [ ] Coordinate with I4 to confirm the linking config passes inviteCode
//       as a route.param into this screen correctly
//
// SOCKET.IO HOOK POINT (for I3):
//   [ ] After joinTrip.fulfilled, emit room join event:
//       socket.emit('join_trip_room', { trip_id: action.payload.trip.id })
//   [ ] Coordinate room naming convention with I3 before implementation

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Dimensions,
  StyleSheet,
} from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Rect,
  Line,
} from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ── Fixture import ────────────────────────────────────────────────────────────
// TODO: Remove this import and replace MOCK_PREVIEW_MEMBERS usages below with:
//       const MOCK_PREVIEW_MEMBERS = useSelector(state => state.trips.currentTrip?.members ?? [])
import { MOCK_PREVIEW_MEMBERS } from '../../fixtures/tripFixtures';

// ── Inline SVG illustration ───────────────────────────────────────────────────
// Depicts two travelers standing beside a large map pin — matching the
// wireframe's hero vector art. No external asset dependency required.
const TravelerIllustration = () => (
  <Svg
    width={SCREEN_WIDTH * 0.72}
    height={SCREEN_WIDTH * 0.72}
    viewBox="0 0 300 300"
  >
    {/* ── Ground shadow ellipse ─────────────────────────────────────────── */}
    <Ellipse cx="150" cy="268" rx="90" ry="12" fill="#E5E7EB" />

    {/* ── Large map pin ────────────────────────────────────────────────── */}
    {/* Pin body */}
    <Path
      d="M150 40 C120 40 96 64 96 94 C96 130 150 185 150 185 C150 185 204 130 204 94 C204 64 180 40 150 40 Z"
      fill="#3B82F6"
    />
    {/* Pin inner circle highlight */}
    <Circle cx="150" cy="90" r="22" fill="#ffffff" opacity="0.9" />
    {/* Pin inner dot */}
    <Circle cx="150" cy="90" r="11" fill="#3B82F6" />
    {/* Pin subtle shadow */}
    <Path
      d="M150 40 C120 40 96 64 96 94 C96 110 108 128 122 148"
      stroke="#2563EB"
      strokeWidth="3"
      fill="none"
      opacity="0.25"
    />

    {/* ── Left traveler (woman, blue jacket) ───────────────────────────── */}
    {/* Body */}
    <Rect x="82" y="188" width="28" height="46" rx="6" fill="#3B82F6" />
    {/* Head */}
    <Circle cx="96" cy="178" r="14" fill="#FBBF24" />
    {/* Hair */}
    <Path d="M82 174 C82 162 110 162 110 174" fill="#92400E" />
    {/* Legs */}
    <Rect x="85" y="230" width="10" height="30" rx="4" fill="#1E3A5F" />
    <Rect x="99" y="230" width="10" height="30" rx="4" fill="#1E3A5F" />
    {/* Left arm pointing toward pin */}
    <Path
      d="M110 200 Q128 192 138 185"
      stroke="#3B82F6"
      strokeWidth="8"
      strokeLinecap="round"
      fill="none"
    />
    {/* Right arm down */}
    <Path
      d="M82 200 Q74 212 72 222"
      stroke="#3B82F6"
      strokeWidth="8"
      strokeLinecap="round"
      fill="none"
    />

    {/* ── Right traveler (man, teal jacket) ────────────────────────────── */}
    {/* Body */}
    <Rect x="192" y="192" width="28" height="44" rx="6" fill="#14B8A6" />
    {/* Head */}
    <Circle cx="206" cy="182" r="13" fill="#FBBF24" />
    {/* Hair */}
    <Path d="M193 178 C193 168 219 168 219 178" fill="#374151" />
    {/* Legs */}
    <Rect x="195" y="232" width="10" height="28" rx="4" fill="#1E3A5F" />
    <Rect x="209" y="232" width="10" height="28" rx="4" fill="#1E3A5F" />
    {/* Left arm pointing toward pin */}
    <Path
      d="M192 202 Q174 193 164 186"
      stroke="#14B8A6"
      strokeWidth="8"
      strokeLinecap="round"
      fill="none"
    />
    {/* Right arm holding bag */}
    <Path
      d="M220 202 Q230 214 232 224"
      stroke="#14B8A6"
      strokeWidth="8"
      strokeLinecap="round"
      fill="none"
    />
    {/* Small bag */}
    <Rect x="226" y="222" width="14" height="16" rx="3" fill="#F59E0B" />

    {/* ── Decorative map dashes on ground ──────────────────────────────── */}
    <Line x1="60" y1="262" x2="80" y2="262" stroke="#D1D5DB" strokeWidth="2" strokeDasharray="4 3" />
    <Line x1="220" y1="262" x2="240" y2="262" stroke="#D1D5DB" strokeWidth="2" strokeDasharray="4 3" />

    {/* ── Small location dots on ground ────────────────────────────────── */}
    <Circle cx="58" cy="250" r="4" fill="#BFDBFE" />
    <Circle cx="242" cy="250" r="4" fill="#BFDBFE" />
    <Circle cx="76" cy="242" r="3" fill="#A7F3D0" />
    <Circle cx="224" cy="242" r="3" fill="#FDE68A" />
  </Svg>
);

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function JoinTripScreen({ route, navigation }) {

  // ── Milestone 2: Route parameter extraction ───────────────────────────────
  // inviteCode arrives from two sources:
  //   1. Deep link:  tripshare://join/<token>  →  { inviteCode: '<token>' }
  //   2. Direct nav: navigation.navigate('JoinTrip', { inviteCode: 'ABCD1234' })
  // The || {} guard prevents a destructuring crash when params are undefined.
  const { inviteCode } = route.params || {};

  // ── Milestone 2: No-token guard render ───────────────────────────────────
  // If no token arrived in params — broken link, expired QR, or direct nav
  // without params — render a self-contained error card instead of the normal
  // join flow. This prevents the screen from showing incomplete UI or making
  // a network call with an undefined token.
  if (!inviteCode) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <View style={styles.guardContainer}>
          {/* Error icon */}
          <View style={styles.guardIconRing}>
            <Text style={styles.guardIconText}>!</Text>
          </View>
          {/* Error heading */}
          <Text style={styles.guardHeading}>Invalid Invite Link</Text>
          {/* Error description */}
          <Text style={styles.guardSubtext}>
            This invite link is missing or has expired.{'\n'}
            Ask your trip organiser for a new link.
          </Text>
          {/* Back button */}
          <TouchableOpacity
            style={styles.guardBackBtn}
            activeOpacity={0.85}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.guardBackBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Normal render — token is present ─────────────────────────────────────
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* ── Back chevron ───────────────────────────────────────────────────── */}
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={styles.backBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={styles.backChevron}>‹</Text>
      </TouchableOpacity>

      {/* ── Main content — vertically centered ─────────────────────────────── */}
      <View style={styles.body}>

        {/* ── Hero illustration ──────────────────────────────────────────── */}
        <View style={styles.illustrationWrapper}>
          <TravelerIllustration />
        </View>

        {/* ── Trip metadata ──────────────────────────────────────────────── */}
        <View style={styles.metaBlock}>
          {/* TODO: Replace with currentTrip.name from joinTrip Redux response */}
          <Text style={styles.metaTripName}>Goa Friends Trip</Text>
          {/* TODO: Replace with currentTrip.creator.username from Redux */}
          <Text style={styles.metaCreator}>Created by John Doe</Text>
          {/* TODO: Replace with currentTrip.start_date → currentTrip.end_date */}
          <Text style={styles.metaDates}>May 20 - May 25, 2024</Text>
        </View>

        {/* ── Member avatars row ─────────────────────────────────────────── */}
        {/* TODO: Replace MOCK_PREVIEW_MEMBERS with trip_members from Redux   */}
        <View style={styles.avatarRow}>
          {MOCK_PREVIEW_MEMBERS.map((member, index) => (
            <View
              key={member.id}
              style={[
                styles.avatarCircle,
                { backgroundColor: member.color },
                index > 0 && styles.avatarOverlap,
                { zIndex: MOCK_PREVIEW_MEMBERS.length - index },
              ]}
            >
              <Text style={styles.avatarInitials}>{member.initials}</Text>
            </View>
          ))}

          {/* +N overflow chip */}
          {/* TODO: Replace static "+5" with computed overflow count from Redux */}
          <View style={[styles.avatarCircle, styles.avatarOverlap, styles.avatarOverflowChip]}>
            <Text style={styles.avatarOverflowText}>+5</Text>
          </View>
        </View>

      </View>

      {/* ── Footer actions ─────────────────────────────────────────────────── */}
      <View style={styles.footer}>

        {/* Primary: Join Trip */}
        {/*
          Milestone 2: inviteCode is now available here from route.params.
          TODO (Next Phase): Replace console.log + navigate with:
            dispatch(joinTrip(inviteCode))
          On fulfilled: navigation.replace('TripDetail', { tripId: payload.trip.id })
          On rejected:  display error from Redux error state
        */}
        <TouchableOpacity
          style={styles.joinButton}
          activeOpacity={0.85}
          onPress={() => {
            console.log('[JoinTripScreen] Join pressed with inviteCode:', inviteCode);
            navigation.navigate('TripDetail', { tripId: undefined });
          }}
        >
          <Text style={styles.joinButtonText}>Join Trip</Text>
        </TouchableOpacity>

        {/* Secondary: Cancel (text-only) */}
        <TouchableOpacity
          style={styles.cancelButton}
          activeOpacity={0.6}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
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

  // Back button
  backBtn: {
    position: 'absolute',
    top: 56,
    left: 16,
    zIndex: 10,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    fontSize: 26,
    color: '#4B5563',
    lineHeight: 30,
  },

  // Body
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },

  // Illustration
  illustrationWrapper: {
    alignItems: 'center',
    marginBottom: 24,
  },

  // Trip metadata
  metaBlock: {
    alignItems: 'center',
    width: '100%',
    marginBottom: 24,
  },
  metaTripName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 4,
  },
  metaCreator: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 4,
  },
  metaDates: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },

  // Avatar row — stacked overlapping circles
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  avatarOverlap: {
    marginLeft: -10,
  },
  avatarInitials: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  avatarOverflowChip: {
    backgroundColor: '#F3F4F6',
    zIndex: 0,
  },
  avatarOverflowText: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '700',
  },

  // Footer
  footer: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    paddingTop: 8,
    gap: 4,
  },
  joinButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  joinButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '600',
  },

  // ── No-token guard card styles ────────────────────────────────────────────
  // Rendered when inviteCode is missing from route.params
  guardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  guardIconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  guardIconText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#EF4444',
    lineHeight: 38,
  },
  guardHeading: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  guardSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  guardBackBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guardBackBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
