// src/screens/trips/TripDetailScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: Milestone 2 — Dynamic Route Parameters + Milestone 3 — Redux Selector Stubs
//
// PURPOSE:
//   Main trip view screen. Reads tripId from navigation params.
//   Data selectors are structured as real Redux reads with fixture fallbacks,
//   ready for the async thunk integration phase.
//
//   MILESTONE 4 UPDATE:
//   Reads passedTripData from route.params. When CreateTripScreen navigates
//   here after form submission it passes the freshly typed values as either:
//     A) route.params.passedTripData  (nested key — original design)
//     B) flat keys directly on route.params (confirmed live payload shape)
//   Both shapes are handled by the robust resolution block below.
//
//   MILESTONE 5 UPDATE — PARAM HANDSHAKE FIX:
//   Root cause of fallback-to-mock bug: payload was sent as flat route.params
//   keys, not nested under passedTripData. Resolution logic now checks both
//   shapes and matches the exact keys in the verified console-log payload:
//     { name, description, dateRange, startDateDisplay, endDateDisplay,
//       start_date, end_date, is_private }
//
//   MILESTONE 6 UPDATE — COVER IMAGE:
//   Hero ImageBackground source reads tripData.coverImageUri when the user
//   picked a photo in CreateTripScreen; falls back to fixture URI otherwise.
//
//   MILESTONE 7 UPDATE — INVITE CARD WIRING:
//   - displayInviteCode: resolves tripData.invite_code with 'ABCD1234' fallback.
//   - inviteUrl: constructed as deep link 'tripshare://join?code=' + code.
//   - handleCopyLink: writes inviteUrl to native clipboard via expo-clipboard,
//     then shows a native Alert confirmation.
//   - handleShareLink: triggers the platform share sheet via Share.share().
//   - Link pill icon, Copy Link button, and Share Link button are all bound.
//
// TODO (Next Phase — Redux Integration):
//   [ ] Import and dispatch fetchTripDetails(tripId) on mount via useEffect
//   [ ] Dispatch clearCurrentTrip on screen unmount (useEffect cleanup)
//   [ ] Remove fixture fallback values once Redux slice is populated
//   [ ] Add QR code block: import QRCode from 'react-native-qrcode-svg'
//       value={`tripshare://join/${currentTrip.invite_code}`}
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

import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  ImageBackground,
  StyleSheet,
  Alert,   // ← Milestone 7: native alert for clipboard confirmation toast
  Share,   // ← Milestone 7: native platform share sheet
} from 'react-native';
import * as Clipboard from 'expo-clipboard'; // ← Milestone 7: expo clipboard API
import QRCode from 'react-native-qrcode-svg'; // ← Milestone 7: QR code generation

// ── Milestone 3: Redux selector stub ─────────────────────────────────────────
import { useDispatch, useSelector } from 'react-redux';
import { fetchTripDetails } from '../../store/tripSlice';
import { endTripApi } from '../../api/tripApi';
import {
  MOCK_DETAIL_MEMBERS,
  MOCK_TRIP_DETAILS,
} from '../../fixtures/tripFixtures';

// ── Avatar helpers ────────────────────────────────────────────────────────────
const getInitials = (name = '') =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const AVATAR_HEX_COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#F97316', '#F43F5E', '#06B6D4'];
const avatarColor = (id) =>
  AVATAR_HEX_COLORS[parseInt(id, 10) % AVATAR_HEX_COLORS.length];

// ── Safe date formatter ───────────────────────────────────────────────────────
// Handles three possible value types:
//   1. JavaScript Date object  — from DateTimePicker in CreateTripScreen
//   2. ISO string              — "2026-06-07T12:16:00.000Z" (form payload)
//   3. Pre-formatted string    — "May 20, 2024" (fixture data passthrough)
const formatDate = (value) => {
  if (!value) return '';
  if (value instanceof Date) {
    return value.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  // ISO string — parse then format
  if (typeof value === 'string' && value.includes('T')) {
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
  }
  // Already a human-readable string — return as-is
  return String(value);
};

// ── Safe dateRange builder ────────────────────────────────────────────────────
// Resolves the display date range from whichever keys are present.
// Key priority order matches the verified live payload structure:
//
//   1. data.dateRange          — "June 7, 2026 - June 18, 2026"  (form + fixture)
//   2. data.startDateDisplay   — "June 7, 2026"  (form payload)
//      + data.endDateDisplay
//   3. data.start_date         — "2026-06-07T12:16:00.000Z"  (form ISO fallback)
//      + data.end_date
//   4. data.startDate          — Date object or string  (fixture field name)
//      + data.endDate
const buildDateRange = (data) => {
  // Path 1: pre-formatted range string
  if (data.dateRange && typeof data.dateRange === 'string') {
    return data.dateRange;
  }
  // Path 2: human-readable display strings from CreateTripScreen payload
  if (data.startDateDisplay || data.endDateDisplay) {
    const start = data.startDateDisplay || '';
    const end   = data.endDateDisplay   || '';
    if (start && end) return `${start} - ${end}`;
    return start || end;
  }
  // Path 3: ISO strings from form payload (snake_case keys)
  if (data.start_date || data.end_date) {
    const start = formatDate(data.start_date);
    const end   = formatDate(data.end_date);
    if (start && end) return `${start} - ${end}`;
    return start || end;
  }
  // Path 4: Date objects or camelCase strings (fixture field names)
  if (data.startDate || data.endDate) {
    const start = formatDate(data.startDate);
    const end   = formatDate(data.endDate);
    if (start && end) return `${start} - ${end}`;
    return start || end;
  }
  return '';
};

// ── Member Row ────────────────────────────────────────────────────────────────
const MemberRow = ({ member, isFirst }) => (
  <View style={[styles.memberRow, !isFirst && styles.memberRowBorder]}>
    {/* Avatar */}
    <View style={styles.memberAvatarWrapper}>
      <View style={[styles.memberAvatar, { backgroundColor: avatarColor(member.id) }]}>
        <Text style={styles.memberAvatarText}>{getInitials(member.username)}</Text>
      </View>
      {/* TODO: Drive dot from is_online boolean via Redux */}
      <View
        style={[
          styles.memberOnlineDot,
          { backgroundColor: member.is_online ? '#22C55E' : '#9CA3AF' },
        ]}
      />
    </View>

    {/* Name + you label */}
    <View style={styles.memberInfoBlock}>
      <Text style={styles.memberName}>
        {member.username}
        {member.isYou && <Text style={styles.memberYouLabel}> You</Text>}
      </Text>
    </View>

    {/* Online indicator dot */}
    <View
      style={[
        styles.memberTrailingDot,
        { backgroundColor: member.is_online ? '#22C55E' : '#D1D5DB' },
      ]}
    />
  </View>
);

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function TripDetailScreen({ route, navigation }) {
  const dispatch = useDispatch();
  const username = useSelector((state) => state.auth.user?.username);

  // ── Milestone 2: Route parameter extraction ───────────────────────────────
  const { tripId, passedTripData } = route.params || {};

  // ── Milestone 3: Redux selector stubs ────────────────────────────────────
  // SWAP CHECKLIST:
  //   [ ] Remove '|| MOCK_TRIP_DETAILS' once fetchTripDetails populates store
  //   [ ] Remove '|| MOCK_DETAIL_MEMBERS' once trip_members is in Redux slice
  //   [ ] Remove fixture imports at top of file
  const selectedTrip = useSelector((state) => state.trips.currentTrip);
  const currentTrip = selectedTrip?.id === tripId ? selectedTrip : { name: 'Loading trip' };
  const tripMembers = currentTrip.members || [];

  // ── Milestone 5: Robust param resolution ─────────────────────────────────
  // Problem: CreateTripScreen sends the payload as flat keys on route.params
  // directly (not nested under passedTripData), so passedTripData was always
  // undefined and the screen fell back to mock data.
  //
  // Fix: check both shapes. A valid live payload is identified by the presence
  // of a `name` key — the one field every real trip must have. If neither
  // passedTripData nor the flat params carry a name, fall back to currentTrip
  // (Redux selector → fixture chain).
  //
  // Shape A: navigation.navigate('TripDetail', { passedTripData: payload })
  //   → passedTripData.name exists ✓
  // Shape B: navigation.navigate('TripDetail', { ...payload })
  //   → route.params.name exists ✓
  // Shape C: navigation.navigate('TripDetail', { tripId: '123' })
  //   → neither has name → falls back to currentTrip / fixture ✓
  const incomingData = passedTripData || route.params;
  const tripData = currentTrip.id ? currentTrip : (incomingData?.name ? incomingData : currentTrip);

  // ── Derived display values ────────────────────────────────────────────────
  // All JSX reads from these — handles key name differences between
  // live payload (name, dateRange, startDateDisplay, is_private) and
  // fixture (name, dateRange, isActive, memberCount, inviteLink).
  const displayName        = tripData.name         || 'Untitled Trip';
  const displayDescription = tripData.description  || '';
  const displayDateRange   = buildDateRange(tripData);

  // isActive: fixture has isActive boolean; live payload has is_private boolean
  // but no isActive. A freshly created trip is always active, so default true.
  const displayIsActive = tripData.isActive ?? (tripData.status === 'active') ?? true;

  const displayMemberCount = tripData.member_count ?? tripData.memberCount ?? tripMembers.length;

  // ── Milestone 6: Cover image source resolution ────────────────────────────
  // Priority:
  //   1. tripData.coverImageUri — local file URI from CreateTripScreen image picker
  //   2. MOCK_TRIP_DETAILS.coverImageUri — fixture/remote URL fallback
  const heroImageSource = tripData.coverImageUri
    ? { uri: tripData.coverImageUri }
    : { uri: MOCK_TRIP_DETAILS.coverImageUri };

  // ── Milestone 7: Invite code + URL resolution ─────────────────────────────
  // invite_code: read from live tripData first, fall back to fixture mock code.
  // inviteUrl: the full shareable web URL constructed from the resolved code.
  const displayInviteCode = tripData.invite_code || 'ABCD1234';
  const inviteUrl         = `frontend://join?inviteCode=${encodeURIComponent(displayInviteCode)}`;

  // ── Milestone 7: handleCopyLink ───────────────────────────────────────────
  // 1. Writes inviteUrl to the device native clipboard via expo-clipboard.
  // 2. Shows a native Alert toast confirming the action to the user.
  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(inviteUrl);
    Alert.alert('Link Copied', 'The invite link has been copied to your clipboard!');
  };

  // ── Milestone 7: handleShareLink ──────────────────────────────────────────
  // Triggers the platform-native share sheet with a pre-composed message and URL.
  // The `url` key is honoured on iOS; Android uses `message` as the share text.
  const handleShareLink = async () => {
    await Share.share({
      message: `Join my trip on Trip-Share! Use invite code: ${displayInviteCode} or click: ${inviteUrl}`,
      url:     inviteUrl,
    });
  };

  const handleEndTrip = () => Alert.alert('End trip?', 'Location sharing will stop for all members.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'End trip', style: 'destructive', onPress: async () => {
      try {
        await endTripApi(tripId);
        await dispatch(fetchTripDetails(tripId));
        navigation.replace('TripEnded', { tripId });
      } catch (error) { Alert.alert('Could not end trip', error.message); }
    } },
  ]);

  // ── Milestone 2: Fetch trigger stub ──────────────────────────────────────
  useEffect(() => {
    if (!tripId) return;
    dispatch(fetchTripDetails(tripId));
    // return () => dispatch(clearCurrentTrip());
    console.log('[TripDetailScreen] tripId from route.params:', tripId);
  }, [dispatch, tripId]);

  // ── Milestone 5: Resolution debug log ────────────────────────────────────
  // Logs which data source won so param handshake issues are instantly visible.
  useEffect(() => {
    const source = (incomingData && incomingData.name)
      ? (passedTripData ? 'passedTripData (nested)' : 'route.params (flat)')
      : 'Redux selector / fixture fallback';
    console.log('[TripDetailScreen] Data source resolved to:', source);
    console.log('[TripDetailScreen] tripData.name:', tripData.name);
    console.log('[TripDetailScreen] tripData.dateRange:', displayDateRange);
    console.log('[TripDetailScreen] tripData.coverImageUri:', tripData.coverImageUri ?? 'none (using fixture)');
    console.log('[TripDetailScreen] displayInviteCode:', displayInviteCode);
    console.log('[TripDetailScreen] inviteUrl:', inviteUrl);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >

        {/* ── Hero Image Header ───────────────────────────────────────────── */}
        {/*
          Milestone 6: source reads from tripData.coverImageUri when the user
          picked a photo in CreateTripScreen. Falls back to the fixture URI
          (a remote Unsplash URL) when no image was selected.
        */}
        <ImageBackground
          source={heroImageSource}
          style={styles.heroImage}
          resizeMode="cover"
        >
          <View style={styles.heroOverlay}>

            {/* Back button */}
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.heroBackBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.heroBackChevron}>‹</Text>
            </TouchableOpacity>

            {/* Bottom-left metadata block */}
            <View style={styles.heroMeta}>

              {/* Trip name — live form value OR Redux OR fixture */}
              <Text style={styles.heroTripName}>{displayName}</Text>

              {/* Date range + Active badge row */}
              <View style={styles.heroMetaRow}>
                {/* Date range — resolved from dateRange / startDateDisplay / ISO / Date */}
                <Text style={styles.heroDateText}>{displayDateRange}</Text>
                {/* Active badge — always shown for freshly created trips */}
                {displayIsActive && (
                  <View style={styles.activeBadge}>
                    <Text style={styles.activeBadgeText}>Active</Text>
                  </View>
                )}
              </View>

            </View>
          </View>
        </ImageBackground>

        {/* ── Invite Members Card ─────────────────────────────────────────── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Invite Members</Text>
            <Text style={styles.cardSubtitle}>Share this link with your friends</Text>
          </View>

          <View style={styles.cardBody}>

            {/* Link pill — Milestone 7: shows live invite code, icon copies link */}
            <View style={styles.linkPill}>
              <Text style={styles.linkPillText} numberOfLines={1}>
                {/* Deep link — matches tripshare://join?code=<INVITE_CODE> */}
                tripshare://join?code={displayInviteCode}
              </Text>
              {/* Milestone 7: icon tap copies the full inviteUrl to clipboard */}
              <TouchableOpacity
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={handleCopyLink}
              >
                <Text style={styles.linkPillCopyIcon}>⎘</Text>
              </TouchableOpacity>
            </View>

            {/* Action buttons */}
            <View style={styles.actionRow}>

              {/* Copy Link — Milestone 7: bound to handleCopyLink */}
              <TouchableOpacity
                style={styles.actionBtnOutline}
                activeOpacity={0.8}
                onPress={handleCopyLink}
              >
                <Text style={styles.actionBtnOutlineIcon}>⎘</Text>
                <Text style={styles.actionBtnOutlineText}>Copy Link</Text>
              </TouchableOpacity>

              {/* Share Link — Milestone 7: bound to handleShareLink */}
              <TouchableOpacity
                style={styles.actionBtnFilled}
                activeOpacity={0.85}
                onPress={handleShareLink}
              >
                <Text style={styles.actionBtnFilledIcon}>↗</Text>
                <Text style={styles.actionBtnFilledText}>Share Link</Text>
              </TouchableOpacity>

            </View>
          </View>
        </View>

        {/* ── Trip Description Card ───────────────────────────────────────── */}
        {/* Renders only when the live payload carries a description string.  */}
        {/* Not present in MOCK_TRIP_DETAILS so invisible on the fixture path. */}
        {!!displayDescription && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Description</Text>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.descriptionText}>{displayDescription}</Text>
            </View>
          </View>
        )}

        {/* ── Members List Card ───────────────────────────────────────────── */}
        <View style={[styles.card, styles.cardNoBodyPadding]}>
          <View style={[styles.cardHeader, styles.cardHeaderBorder]}>
            <Text style={styles.cardTitle}>Members ({displayMemberCount})</Text>
          </View>

          {tripMembers.map((member, index) => (
            <MemberRow key={member.id} member={member} isFirst={index === 0} />
          ))}

          {displayMemberCount > tripMembers.length && (
            <TouchableOpacity
              style={styles.moreRow}
              onPress={() => navigation.navigate('MembersLocation', { tripId })}
            >
              <Text style={styles.moreRowText}>
                +{displayMemberCount - tripMembers.length} more members
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── QR Invite Block ─────────────────────────────────────────────── */}
        <View style={[styles.card, styles.qrCard]}>
          <QRCode
            value={inviteUrl}
            size={180}
            color="#111827"
            backgroundColor="#FFFFFF"
          />
          <Text style={styles.qrSubtext}>Scan to join this trip</Text>
        </View>

        {/* ── Navigation Actions ──────────────────────────────────────────── */}
        <View style={styles.navActions}>

          {currentTrip.owner_username === username && currentTrip.status === 'active' && (
            <TouchableOpacity style={styles.navBtnOutline} onPress={handleEndTrip}>
              <Text style={styles.navBtnOutlineText}>End trip</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.navBtnFilled}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('MembersLocation', { tripId })}
          >
            <Text style={styles.navBtnFilledText}>View Members & Location</Text>
          </TouchableOpacity>

          {/* TODO: Confirm 'Map' screen name with I3 before implementation */}
          <TouchableOpacity
            style={styles.navBtnOutline}
            activeOpacity={0.85}
              onPress={() => navigation.navigate('MembersLocation', { tripId })}
          >
            <Text style={styles.navBtnOutlineText}>Open Live Map</Text>
          </TouchableOpacity>

        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
// Zero changes from original — every style key preserved exactly as authored.
const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // ── Hero ──────────────────────────────────────────────────────────────────
  heroImage: {
    width: '100%',
    height: 208,
  },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.40)',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 48,
  },
  heroBackBtn: {
    position: 'absolute',
    top: 48,
    left: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.30)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBackChevron: {
    color: '#ffffff',
    fontSize: 22,
    lineHeight: 26,
  },
  heroMeta: {
    marginTop: 'auto',
  },
  heroTripName: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  heroDateText: {
    color: 'rgba(255,255,255,0.80)',
    fontSize: 12,
    fontWeight: '500',
  },
  activeBadge: {
    backgroundColor: '#22C55E',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  activeBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },

  // ── Cards ─────────────────────────────────────────────────────────────────
  card: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardNoBodyPadding: {},
  cardHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  cardHeaderBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  cardBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  // ── Description ───────────────────────────────────────────────────────────
  descriptionText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },

  // ── Invite link pill ──────────────────────────────────────────────────────
  linkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  linkPillText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: '#2563EB',
  },
  linkPillCopyIcon: {
    fontSize: 16,
    color: '#93C5FD',
    marginLeft: 8,
  },

  // ── Action button row ─────────────────────────────────────────────────────
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 6,
  },
  actionBtnOutlineIcon: {
    fontSize: 13,
    color: '#2563EB',
  },
  actionBtnOutlineText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },
  actionBtnFilled: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 6,
  },
  actionBtnFilledIcon: {
    fontSize: 13,
    color: '#ffffff',
  },
  actionBtnFilledText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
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
  memberAvatarWrapper: {
    position: 'relative',
    marginRight: 12,
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  memberOnlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  memberInfoBlock: {
    flex: 1,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  memberYouLabel: {
    fontSize: 12,
    fontWeight: '400',
    color: '#9CA3AF',
  },
  memberTrailingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // +more row
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  moreRowText: {
    fontSize: 14,
    color: '#9CA3AF',
  },

  // ── QR block ──────────────────────────────────────────────────────────────
  qrCard: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  qrBox: {
    width: 112,
    height: 112,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrBoxText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  qrSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
  },

  // ── Nav action buttons ────────────────────────────────────────────────────
  navActions: {
    marginHorizontal: 16,
    marginTop: 16,
    gap: 12,
  },
  navBtnFilled: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnFilledText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  navBtnOutline: {
    borderWidth: 1.5,
    borderColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnOutlineText: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '600',
  },
});
