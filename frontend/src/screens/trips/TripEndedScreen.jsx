// src/screens/trips/TripEndedScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: UI Refactor — StyleSheet (NativeWind-independent, guaranteed render)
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
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  StyleSheet,
} from 'react-native';

// ── Fixture import ────────────────────────────────────────────────────────────
// CONFETTI is a pure UI constant — it has no backend equivalent and will never
// be replaced by an API response. It is centralised here purely for file hygiene.
import { CONFETTI } from '../../fixtures/tripFixtures';

export default function TripEndedScreen({ route, navigation }) {

  // TODO: const { tripId } = route.params || {};
  // TODO: Read currentTrip summary data from Redux for display

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* ── Main centered content ─────────────────────────────────────────── */}
      <View style={styles.body}>

        {/* ── Success badge + confetti illustration ─────────────────────── */}
        <View style={styles.badgeWrapper}>

          {/* Confetti layer — absolutely positioned around the badge */}
          <View style={styles.confettiCanvas}>
            {CONFETTI.map((dot, i) => (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  top: dot.top,
                  left: dot.left,
                  width: dot.w,
                  height: dot.h,
                  backgroundColor: dot.color,
                  borderRadius: dot.br,
                  transform: [{ rotate: `${dot.r}deg` }],
                  opacity: 0.85,
                }}
              />
            ))}

            {/* Green checkmark circle — centred over confetti */}
            <View style={styles.badgeCenterWrapper}>
              {/* Outer soft green halo */}
              <View style={styles.badgeHalo}>
                {/* Solid green circle */}
                <View style={styles.badgeSolid}>
                  {/* Checkmark */}
                  <Text style={styles.badgeCheckmark}>✓</Text>
                </View>
              </View>
            </View>
          </View>

        </View>

        {/* ── Typography block ─────────────────────────────────────────────── */}

        {/* Large bold heading */}
        <Text style={styles.heading}>Trip Ended</Text>

        {/* Descriptor subtext */}
        {/* TODO: Replace static trip name with currentTrip.name from Redux */}
        <Text style={styles.subtext}>
          Goa Friends Trip has ended.{'\n'}Thank you for traveling together!
        </Text>

        {/* ── Trip summary stats block ──────────────────────────────────────── */}
        {/* TODO: Replace placeholders with real stats from Redux currentTrip   */}
        {/* TODO: Add total distance, duration, and final member count here     */}
        {/* [ Trip name ]          → currentTrip.name                          */}
        {/* [ Trip dates ]         → currentTrip.start_date → end_date         */}
        {/* [ Final member count ] → currentTrip.member_count                  */}
        {/* [ Trip summary stats ] → distance, hours, etc.                     */}

      </View>

      {/* ── Footer: Back to Home button ───────────────────────────────────── */}
      {/* TODO: Replace with navigation.reset() to clear stack back to TripsHome */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.backToHomeBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('TripsHome')}
        >
          <Text style={styles.backToHomeBtnText}>Back to Home</Text>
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

  // Body — vertically and horizontally centered
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },

  // Badge + confetti wrapper
  badgeWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },

  // Confetti canvas — fixed size container for absolute-positioned dots
  confettiCanvas: {
    width: 300,
    height: 160,
    position: 'relative',
  },

  // Badge centered absolutely over confetti canvas
  badgeCenterWrapper: {
    position: 'absolute',
    top: 22,
    left: 0,
    right: 0,
    alignItems: 'center',
  },

  // Outer soft green halo ring
  badgeHalo: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Solid green filled circle
  badgeSolid: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },

  // White checkmark inside badge
  badgeCheckmark: {
    fontSize: 36,
    color: '#ffffff',
    lineHeight: 42,
    fontWeight: '700',
  },

  // Typography
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 12,
  },
  subtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 16,
  },

  // Footer
  footer: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    paddingTop: 12,
    backgroundColor: '#ffffff',
  },
  backToHomeBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backToHomeBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
