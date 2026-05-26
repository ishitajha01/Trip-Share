// src/screens/trips/JoinTripScreen.jsx
// Intern 2 (I2) - Join Trip via invite token (deep link / QR scan).

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { joinTrip, clearTripError } from '../../store/tripSlice';

export default function JoinTripScreen({ route, navigation }) {
  // ── inviteToken arrives via navigation params (deep link or QR scan result) ─
  const { inviteToken } = route.params || {};

  const dispatch = useDispatch();
  const { loading, error, currentTrip } = useSelector((state) => state.trips);

  const [isJoining, setIsJoining] = useState(false);

  // ── Clear stale errors on mount ───────────────────────────────────────────
  useEffect(() => {
    dispatch(clearTripError());
  }, []);

  // ── Navigate to active trip when join succeeds ────────────────────────────
  useEffect(() => {
    if (isJoining && !loading && !error && currentTrip) {
      setIsJoining(false);
      // Route user into the live trip experience
      navigation.replace('TripDetail', { tripId: currentTrip.id });
    }
  }, [isJoining, loading, error, currentTrip]);

  // ── Show error alert when join fails ─────────────────────────────────────
  useEffect(() => {
    if (isJoining && !loading && error) {
      setIsJoining(false);
      Alert.alert(
        'Could not join trip',
        typeof error === 'string' ? error : 'The invite link may be invalid or expired.',
        [{ text: 'OK' }]
      );
    }
  }, [isJoining, loading, error]);

  // ── SOCKET.IO HOOK POINT ──────────────────────────────────────────────────
  // After a successful joinTrip, the backend emits a "member_joined" event to
  // all members in the trip room. You don't need to listen here — TripDetailScreen
  // handles that. However, if you pre-join a socket room before the HTTP call
  // resolves, add it here:
  //
  //   const handleConfirmJoin = () => {
  //     setIsJoining(true);
  //     dispatch(joinTrip(inviteToken)).then((action) => {
  //       if (joinTrip.fulfilled.match(action)) {
  //         socket.emit('join_trip_room', { trip_id: action.payload.id });
  //       }
  //     });
  //   };
  // ─────────────────────────────────────────────────────────────────────────

  const handleConfirmJoin = () => {
    if (!inviteToken) {
      Alert.alert('Invalid Link', 'No invite token found. Please try scanning the QR again.');
      return;
    }
    setIsJoining(true);
    dispatch(joinTrip(inviteToken));
  };

  // ── No token guard ────────────────────────────────────────────────────────
  if (!inviteToken) {
    return (
      <View style={styles.centeredState}>
        <StatusBar barStyle="light-content" backgroundColor="#0F1923" />
        <Text style={styles.errorEmoji}>🔗</Text>
        <Text style={styles.errorTitle}>No Invite Token</Text>
        <Text style={styles.errorSub}>
          This screen requires an invite token from a QR scan or shared link.
        </Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F1923" />

      {/* Back link */}
      <TouchableOpacity style={styles.topBack} onPress={() => navigation.goBack()}>
        <Text style={styles.topBackText}>← Back</Text>
      </TouchableOpacity>

      {/* Central content */}
      <View style={styles.content}>
        {/* Invite visual */}
        <View style={styles.iconCircle}>
          <Text style={styles.iconEmoji}>✈️</Text>
        </View>

        <Text style={styles.title}>You're Invited!</Text>
        <Text style={styles.subtitle}>
          Someone shared a TripShare invite with you. Tap below to join the trip.
        </Text>

        {/* Token preview card */}
        <View style={styles.tokenCard}>
          <Text style={styles.tokenLabel}>INVITE TOKEN</Text>
          <Text style={styles.tokenValue} numberOfLines={1} ellipsizeMode="middle">
            {inviteToken}
          </Text>
        </View>

        {/* Confirm and Join button */}
        <TouchableOpacity
          style={[styles.joinBtn, loading && styles.joinBtnDisabled]}
          onPress={handleConfirmJoin}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#0F1923" size="small" />
          ) : (
            <Text style={styles.joinBtnText}>✓  Confirm and Join</Text>
          )}
        </TouchableOpacity>

        {/* Decline / Cancel */}
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => navigation.goBack()}
          disabled={loading}
        >
          <Text style={styles.cancelBtnText}>Decline</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const COLORS = {
  bg: '#0F1923',
  surface: '#1A2636',
  border: '#243447',
  accent: '#4ECDC4',
  accentAlt: '#FF6B6B',
  textPrimary: '#F0F4F8',
  textSecondary: '#8FA3B1',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topBack: {
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  topBackText: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },

  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },

  iconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#1A2636',
    borderWidth: 2,
    borderColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  iconEmoji: { fontSize: 40 },

  title: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },

  tokenCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    width: '100%',
    marginBottom: 28,
  },
  tokenLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  tokenValue: {
    fontSize: 14,
    color: COLORS.accent,
    fontWeight: '600',
    letterSpacing: 0.5,
  },

  joinBtn: {
    backgroundColor: COLORS.accent,
    width: '100%',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  joinBtnDisabled: { opacity: 0.6 },
  joinBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F1923',
    letterSpacing: 0.3,
  },

  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  cancelBtnText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // Error / no-token state
  centeredState: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  errorEmoji: { fontSize: 48, marginBottom: 16 },
  errorTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  errorSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  backBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backBtnText: { color: COLORS.accent, fontWeight: '600', fontSize: 14 },
});
