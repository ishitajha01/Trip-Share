// src/screens/trips/TripDetailScreen.jsx
// Intern 2 (I2) - Trip Detail: metadata, member list, QR code, share/copy invite.

import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Share,
  Clipboard,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import QRCode from 'react-native-qrcode-svg';
import { fetchTripDetails, clearCurrentTrip } from '../../store/tripSlice';

// ── Member row component ──────────────────────────────────────────────────────
const MemberRow = ({ member, index }) => (
  <View style={styles.memberRow}>
    <View style={[styles.memberAvatar, { backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }]}>
      <Text style={styles.memberAvatarText}>
        {(member.username || member.name || '?')[0].toUpperCase()}
      </Text>
    </View>
    <View style={styles.memberInfo}>
      <Text style={styles.memberName}>{member.username || member.name}</Text>
      {member.role ? <Text style={styles.memberRole}>{member.role}</Text> : null}
    </View>
    {member.is_online ? <View style={styles.onlineDot} /> : null}
  </View>
);

// ── TripDetailScreen ──────────────────────────────────────────────────────────
export default function TripDetailScreen({ route, navigation }) {
  const { tripId } = route.params;
  const dispatch = useDispatch();
  const { currentTrip, loading, error } = useSelector((state) => state.trips);

  // ── Fetch on mount ────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchTripDetails(tripId));
    // Cleanup: clear currentTrip when user leaves this screen
    return () => {
      dispatch(clearCurrentTrip());
    };
  }, [tripId]);

  // ── SOCKET.IO HOOK POINT ──────────────────────────────────────────────────
  // Once the trip is loaded, join the trip's Socket.IO room so real-time
  // member presence and location updates arrive automatically.
  //
  // Example (add inside a separate useEffect after currentTrip is loaded):
  //   useEffect(() => {
  //     if (!currentTrip) return;
  //     socket.emit('join_trip_room', { trip_id: currentTrip.id });
  //
  //     socket.on('member_joined', (payload) => dispatch(updateTripMembers(payload)));
  //     socket.on('member_left',   (payload) => dispatch(updateTripMembers(payload)));
  //     socket.on('trip_ended',    ()        => navigation.navigate('Home'));
  //
  //     return () => {
  //       socket.emit('leave_trip_room', { trip_id: currentTrip.id });
  //       socket.off('member_joined');
  //       socket.off('member_left');
  //       socket.off('trip_ended');
  //     };
  //   }, [currentTrip?.id]);
  // ─────────────────────────────────────────────────────────────────────────

  // ── Invite deep link ─────────────────────────────────────────────────────
  const inviteLink = currentTrip?.invite_token
    ? `tripshare://join/${currentTrip.invite_token}`
    : null;

  const handleCopyLink = () => {
    if (!inviteLink) return;
    Clipboard.setString(inviteLink);
    Alert.alert('Copied!', 'Invite link copied to clipboard.');
  };

  const handleShareLink = async () => {
    if (!inviteLink) return;
    try {
      await Share.share({
        message: `Join my TripShare trip "${currentTrip.name}"! Use this link: ${inviteLink}`,
        title: `Join ${currentTrip.name} on TripShare`,
      });
    } catch (e) {
      Alert.alert('Share Error', e.message);
    }
  };

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loading && !currentTrip) {
    return (
      <View style={styles.centeredState}>
        <ActivityIndicator size="large" color="#4ECDC4" />
        <Text style={styles.loadingText}>Loading trip details…</Text>
      </View>
    );
  }

  // ── Error state ───────────────────────────────────────────────────────────
  if (error && !currentTrip) {
    return (
      <View style={styles.centeredState}>
        <Text style={styles.errorEmoji}>⚠️</Text>
        <Text style={styles.errorTitle}>Failed to load trip</Text>
        <TouchableOpacity
          style={styles.retryBtn}
          onPress={() => dispatch(fetchTripDetails(tripId))}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!currentTrip) return null;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F1923" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <View style={[styles.statusPill, currentTrip.status === 'active' ? styles.pillActive : styles.pillPast]}>
            <Text style={styles.pillText}>{(currentTrip.status || 'past').toUpperCase()}</Text>
          </View>
          <Text style={styles.tripName}>{currentTrip.name}</Text>
          {currentTrip.description ? (
            <Text style={styles.tripDesc}>{currentTrip.description}</Text>
          ) : null}
        </View>

        {/* Meta Card */}
        <View style={styles.card}>
          <MetaRow icon="📅" label="Dates" value={`${currentTrip.start_date} → ${currentTrip.end_date}`} />
          <MetaRow icon="🔒" label="Privacy" value={currentTrip.is_private ? 'Private' : 'Public'} />
          <MetaRow icon="👥" label="Members" value={`${currentTrip.members?.length ?? 0} joined`} />
          {currentTrip.created_by ? (
            <MetaRow icon="👤" label="Organiser" value={currentTrip.created_by} />
          ) : null}
        </View>

        {/* QR Code Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Invite via QR Code</Text>
          <Text style={styles.sectionSubtitle}>
            Others can scan this to join the trip instantly.
          </Text>
          <View style={styles.qrContainer}>
            {currentTrip.invite_token ? (
              <QRCode
                value={inviteLink}
                size={180}
                color="#F0F4F8"
                backgroundColor="#1A2636"
              />
            ) : (
              <Text style={styles.noTokenText}>No invite token available.</Text>
            )}
          </View>

          {/* Share Buttons */}
          <View style={styles.shareRow}>
            <TouchableOpacity style={styles.shareBtn} onPress={handleCopyLink} activeOpacity={0.8}>
              <Text style={styles.shareBtnText}>📋  Copy Link</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.shareBtn, styles.shareBtnAccent]}
              onPress={handleShareLink}
              activeOpacity={0.8}
            >
              <Text style={[styles.shareBtnText, styles.shareBtnAccentText]}>↑  Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Members List */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Members ({currentTrip.members?.length ?? 0})</Text>
          {currentTrip.members && currentTrip.members.length > 0 ? (
            currentTrip.members.map((member, idx) => (
              <MemberRow key={String(member.id || idx)} member={member} index={idx} />
            ))
          ) : (
            <Text style={styles.noMembersText}>No members yet.</Text>
          )}
        </View>

        {/* Go to Live Map CTA */}
        {currentTrip.status === 'active' && (
          <TouchableOpacity
            style={styles.mapBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Map', { tripId: currentTrip.id })}
          >
            <Text style={styles.mapBtnText}>🗺️  Open Live Map</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ── Utility sub-component ─────────────────────────────────────────────────────
const MetaRow = ({ icon, label, value }) => (
  <View style={styles.metaRow}>
    <Text style={styles.metaIcon}>{icon}</Text>
    <Text style={styles.metaLabel}>{label}</Text>
    <Text style={styles.metaValue}>{value}</Text>
  </View>
);

// ── Constants ─────────────────────────────────────────────────────────────────
const AVATAR_COLORS = ['#4ECDC4', '#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF'];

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
  container: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { paddingBottom: 20 },

  centeredState: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: { color: COLORS.textSecondary, fontSize: 14 },
  errorEmoji: { fontSize: 40 },
  errorTitle: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '700' },
  retryBtn: {
    marginTop: 8,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: '#0F1923', fontWeight: '700' },

  header: {
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backBtn: { marginBottom: 12 },
  backText: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  statusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    marginBottom: 10,
  },
  pillActive: { backgroundColor: '#1A3A2A' },
  pillPast: { backgroundColor: '#2A2A1A' },
  pillText: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: '#4CAF50' },
  tripName: { fontSize: 26, fontWeight: '800', color: COLORS.textPrimary },
  tripDesc: { fontSize: 14, color: COLORS.textSecondary, marginTop: 6, lineHeight: 20 },

  card: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  metaIcon: { fontSize: 16, marginRight: 10 },
  metaLabel: { fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  metaValue: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '600' },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  sectionSubtitle: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 16 },

  qrContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: '#1A2636',
    borderRadius: 12,
    marginBottom: 16,
  },
  noTokenText: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center' },

  shareRow: { flexDirection: 'row', gap: 12 },
  shareBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  shareBtnAccent: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  shareBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  shareBtnAccentText: { color: '#0F1923' },

  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  memberAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  memberAvatarText: { color: '#0F1923', fontWeight: '700', fontSize: 15 },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  memberRole: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  onlineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4CAF50',
  },
  noMembersText: { color: COLORS.textSecondary, fontSize: 13, paddingVertical: 8 },

  mapBtn: {
    backgroundColor: '#1A2636',
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  mapBtnText: { color: COLORS.accent, fontWeight: '700', fontSize: 15 },
});
