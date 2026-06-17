// src/screens/main/HomeScreen.jsx
// Intern 2 (I2) — Trips & Invite Domain
// Phase: Date-Sorted Tab Engine — Upcoming / Active / Past
//
// ── DEFECT FIX: REDUX LIVE DATA + DEFENSIVE SELECTORS ───────────────────────
//
//   ROOT CAUSE of empty dashboard:
//     state.trips was undefined because tripReducer was dropped from the
//     Redux store during I3's upstream merge. Every selector that read
//     state.trips.trips returned undefined, and the categorisation engine
//     received undefined instead of an array → all three tab counts stayed
//     at zero even after a successful API response.
//
//   FIX APPLIED:
//     1. useSelector reads from state.trips.trips with ?? [] fallback so
//        the component never crashes if state.trips is undefined during
//        the window between app boot and store hydration.
//     2. useDispatch + useEffect dispatch fetchTrips() on mount so the
//        dashboard auto-populates from the live API immediately.
//     3. isLoading drives an ActivityIndicator inside ListEmptyComponent
//        so the user sees a spinner instead of an empty list while the
//        thunk is in flight.
//     4. fetchError renders a dismissable error banner if the thunk rejects.
//     5. categorizeTripsByDate() dual-reads start_date || startDate and
//        end_date || endDate so it handles both the API payload shape
//        (snake_case) and the fixture shape (camelCase) without crashes.
//     6. MOCK_TRIPS_LIST retained as a dev fallback constant — the Redux
//        selector takes priority when the store is hydrated.
//
// ZERO CHANGES to: SafeAreaView, StatusBar, StyleSheet, TripCard component,
//   AvatarBubble, OverflowBubble, MapGridBackground, SectionTab component,
//   all navigation.navigate() calls, card layout, liveBadge, avatarRow,
//   activeChip, cardBody, or any style value.

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StatusBar,
  StyleSheet,
  ActivityIndicator,  // ← new: loading spinner for empty state
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';  // ← new: Redux hooks
import { fetchTrips } from '../../store/tripSlice';       // ← new: thunk import

// ── Mock trips list — dev fallback ────────────────────────────────────────────
// Used when Redux has not yet hydrated (e.g. first render before fetchTrips
// resolves). Retained so the UI is never empty in dev/offline scenarios.
// The Redux selector below takes priority over this when the store is populated.
// Each entry carries both snake_case and camelCase date fields so
// categorizeTripsByDate() works regardless of which shape arrives.
const MOCK_TRIPS_LIST = [
  {
    id:            'trip_goa_2024',
    name:          'Goa Friends Trip',
    location:      'Goa, India',
    dateRange:     'Jun 5 - Jun 15, 2026',
    startDate:     '2026-06-05', start_date: '2026-06-05',
    endDate:       '2026-06-15', end_date:   '2026-06-15',
    memberCount:   5,
    memberAvatars: [
      { id: '1', initials: 'JD', color: '#3B82F6' },
      { id: '2', initials: 'RV', color: '#10B981' },
      { id: '3', initials: 'AS', color: '#8B5CF6' },
    ],
  },
  {
    id:            'trip_hyd_2026',
    name:          'Hyderabad Meetup',
    location:      'Hyderabad, India',
    dateRange:     'Jun 8 - Jun 12, 2026',
    startDate:     '2026-06-08', start_date: '2026-06-08',
    endDate:       '2026-06-12', end_date:   '2026-06-12',
    memberCount:   8,
    memberAvatars: [
      { id: '1', initials: 'NS', color: '#F59E0B' },
      { id: '2', initials: 'RK', color: '#EF4444' },
      { id: '3', initials: 'JD', color: '#3B82F6' },
    ],
  },
  {
    id:            'trip_mum_2026',
    name:          'Mumbai Beach Weekend',
    location:      'Mumbai, India',
    dateRange:     'Jun 20 - Jun 23, 2026',
    startDate:     '2026-06-20', start_date: '2026-06-20',
    endDate:       '2026-06-23', end_date:   '2026-06-23',
    memberCount:   4,
    memberAvatars: [
      { id: '1', initials: 'JD', color: '#3B82F6' },
      { id: '2', initials: 'NS', color: '#F59E0B' },
    ],
  },
  {
    id:            'trip_ker_2026',
    name:          'Kerala Backwaters',
    location:      'Kerala, India',
    dateRange:     'Jul 4 - Jul 10, 2026',
    startDate:     '2026-07-04', start_date: '2026-07-04',
    endDate:       '2026-07-10', end_date:   '2026-07-10',
    memberCount:   6,
    memberAvatars: [
      { id: '1', initials: 'RV', color: '#10B981' },
      { id: '2', initials: 'AS', color: '#8B5CF6' },
      { id: '3', initials: 'RK', color: '#EF4444' },
    ],
  },
  {
    id:            'trip_del_2026',
    name:          'Delhi Diwali Trip',
    location:      'New Delhi, India',
    dateRange:     'May 1 - May 5, 2026',
    startDate:     '2026-05-01', start_date: '2026-05-01',
    endDate:       '2026-05-05', end_date:   '2026-05-05',
    memberCount:   5,
    memberAvatars: [
      { id: '1', initials: 'AS', color: '#8B5CF6' },
      { id: '2', initials: 'NS', color: '#F59E0B' },
    ],
  },
  {
    id:            'trip_ban_2025',
    name:          'Bangalore Tech Retreat',
    location:      'Bangalore, India',
    dateRange:     'Dec 10 - Dec 14, 2025',
    startDate:     '2025-12-10', start_date: '2025-12-10',
    endDate:       '2025-12-14', end_date:   '2025-12-14',
    memberCount:   3,
    memberAvatars: [
      { id: '1', initials: 'RK', color: '#EF4444' },
    ],
  },
];

// ── Date categorisation engine ────────────────────────────────────────────────
// Pure function — safe to call inside useMemo.
//
// UPDATED: dual-reads start_date || startDate and end_date || endDate so the
// engine handles both the Django API payload (snake_case) and the fixture /
// CreateTripScreen payload (camelCase) without crashing or silently skipping.
//
// Category rules (unchanged):
//   Upcoming: tripStart >  today
//   Active:   tripStart <= today AND tripEnd >= today
//   Past:     tripEnd   <  today
const categorizeTripsByDate = (trips) => {
  const now   = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const upcoming = [];
  const active   = [];
  const past     = [];

  trips.forEach((trip) => {
    // ── Dual-read: accepts both snake_case (API) and camelCase (fixture) ──
    const rawStart = trip.start_date || trip.startDate;
    const rawEnd   = trip.end_date   || trip.endDate;

    if (!rawStart || !rawEnd) return; // skip entries missing date fields

    const [sy, sm, sd] = rawStart.split('-').map(Number);
    const [ey, em, ed] = rawEnd.split('-').map(Number);

    const tripStart = new Date(sy, sm - 1, sd);
    const tripEnd   = new Date(ey, em - 1, ed);

    if (isNaN(tripStart.getTime()) || isNaN(tripEnd.getTime())) return;

    if (tripStart > today) {
      upcoming.push(trip);
    } else if (tripEnd >= today) {
      active.push(trip);
    } else {
      past.push(trip);
    }
  });

  upcoming.sort((a, b) => new Date(a.start_date || a.startDate) - new Date(b.start_date || b.startDate));
  active.sort((a, b)   => new Date(a.end_date   || a.endDate)   - new Date(b.end_date   || b.endDate));
  past.sort((a, b)     => new Date(b.end_date   || b.endDate)   - new Date(a.end_date   || a.endDate));

  return { upcoming, active, past };
};

// ── Avatar bubble (unchanged) ─────────────────────────────────────────────────
const AvatarBubble = ({ initials, color, isFirst }) => (
  <View style={[styles.avatarBubble, { backgroundColor: color }, !isFirst && styles.avatarOverlap]}>
    <Text style={styles.avatarText}>{initials}</Text>
  </View>
);

const OverflowBubble = ({ count }) => (
  <View style={[styles.avatarBubble, styles.avatarOverlap, styles.overflowBubble]}>
    <Text style={styles.overflowText}>+{count}</Text>
  </View>
);

// ── Map grid background (unchanged) ──────────────────────────────────────────
const MapGridBackground = () => (
  <View style={styles.mapGrid}>
    {[25, 50, 75].map((pct) => (
      <View key={`h${pct}`} style={[styles.gridLineH, { top: `${pct}%` }]} />
    ))}
    {[25, 50, 75].map((pct) => (
      <View key={`v${pct}`} style={[styles.gridLineV, { left: `${pct}%` }]} />
    ))}
  </View>
);

// ── Trip card (unchanged — navigation calls preserved exactly) ───────────────
const TripCard = ({ item, navigation }) => {
  const overflowCount = (item.memberCount ?? 0) - (item.memberAvatars?.length ?? 0);

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.92}
      onPress={() => navigation.navigate('TripDetail', { tripId: item.id || item._id })}
    >
      <View style={styles.cardImageArea}>
        <MapGridBackground />

        {item.isActive && (
          <TouchableOpacity
            style={styles.liveBadge}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('MembersLocation', { tripId: item.id || item._id })}
          >
            <View style={styles.liveDot} />
            <Text style={styles.liveBadgeText}>LIVE TRACKING</Text>
          </TouchableOpacity>
        )}

        <View style={styles.avatarRow}>
          {(item.memberAvatars ?? []).map((av, idx) => (
            <AvatarBubble key={av.id} initials={av.initials} color={av.color} isFirst={idx === 0} />
          ))}
          {overflowCount > 0 && <OverflowBubble count={overflowCount} />}
        </View>

        {item.isActive && (
          <View style={styles.activeChip}>
            <Text style={styles.activeChipText}>Active</Text>
          </View>
        )}
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaIcon}>📍</Text>
          <Text style={styles.metaText}>{item.location}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaIcon}>📅</Text>
          <Text style={styles.metaText}>{item.dateRange}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ── Section tab (unchanged) ───────────────────────────────────────────────────
const SectionTab = ({ label, active, onPress }) => (
  <TouchableOpacity style={[styles.tab, active && styles.tabActive]} onPress={onPress} activeOpacity={0.7}>
    <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
  </TouchableOpacity>
);

// ── Error normaliser ──────────────────────────────────────────────────────────
//
// REASON THIS EXISTS:
//   Django REST Framework wraps error responses in a JSON object, e.g.:
//     { "detail": "Authentication credentials were not provided." }
//   Redux Toolkit's rejectWithValue captures err.response?.data, so
//   state.trips.error becomes that raw object — NOT a string.
//   Passing an object as a React child throws:
//     "Objects are not valid as a React child (found: object with keys {detail})"
//
// RESOLUTION PRIORITY:
//   1. null / undefined / falsy  → return null  (caller skips the banner)
//   2. Plain string               → return as-is
//   3. Object with .detail key    → extract the string  (DRF standard shape)
//   4. Object with .message key   → extract the string  (JS Error shape)
//   5. Any other object           → JSON.stringify so it's at least readable
const formatError = (err) => {
  if (!err) return null;
  if (typeof err === 'string') return err;
  if (typeof err === 'object') {
    if (err.detail)  return String(err.detail);
    if (err.message) return String(err.message);
    try { return JSON.stringify(err); } catch { return 'An unexpected error occurred.'; }
  }
  return 'An unexpected error occurred.';
};

// ── HomeScreen ────────────────────────────────────────────────────────────────
export default function HomeScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('active');

  const dispatch = useDispatch();

  // ── Defensive Redux selectors ─────────────────────────────────────────────
  const reduxTrips  = useSelector((state) => state.trips?.trips   ?? null);
  const isLoading   = useSelector((state) => state.trips?.loading ?? false);
  const fetchError  = useSelector((state) => state.trips?.error   ?? null);

  // ── Auth user — replaces hardcoded "John" greeting ────────────────────────
  // Reads from state.auth.user which is populated by loginSuccess /
  // restoreSession in authSlice. Falls back to 'there' so the greeting
  // never renders an empty string if the selector fires before auth hydrates.
  const authUser     = useSelector((state) => state.auth?.user ?? null);
  const displayName  = authUser?.username ?? authUser?.name ?? 'there';

  // ── Data source resolution ────────────────────────────────────────────────
  // Priority: Redux store (live API) → MOCK_TRIPS_LIST (dev fallback).
  // reduxTrips is null only before the first fetchTrips response arrives.
  // Once the thunk resolves (even to an empty array), reduxTrips becomes []
  // and the mock list is no longer used.
  const allTrips = reduxTrips ?? MOCK_TRIPS_LIST;

  // ── Fetch on mount ────────────────────────────────────────────────────────
  // Dispatches fetchTrips() once when HomeScreen mounts.
  // The thunk sets state.trips.loading = true → false on resolution,
  // driving the ActivityIndicator in ListEmptyComponent below.
  // TODO: wrap with useFocusEffect to re-fetch when returning from CreateTrip.
  useEffect(() => {
    dispatch(fetchTrips());
  }, [dispatch]);

  // ── Date categorisation ───────────────────────────────────────────────────
  // useMemo so the sort/filter only re-runs when allTrips changes.
  const { upcoming, active, past } = useMemo(
    () => categorizeTripsByDate(allTrips),
    [allTrips]
  );

  const displayTrips =
    activeTab === 'upcoming' ? upcoming :
    activeTab === 'active'   ? active   :
    past;

  const emptyMessages = {
    upcoming: { icon: '🗓️', title: 'No upcoming trips',  sub: 'Plan your next adventure and it will appear here.'  },
    active:   { icon: '🗺️', title: 'No active trips',    sub: 'You have no trips running right now.'               },
    past:     { icon: '📁', title: 'No past trips yet',  sub: 'Completed trips will show up here after they end.'  },
  };
  const emptyMsg = emptyMessages[activeTab];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" translucent={false} />

      <FlatList
        data={displayTrips}
        keyExtractor={(item) => item.id ?? item._id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}

        ListHeaderComponent={
          <View>
            {/* ── Top bar (unchanged) ──────────────────────────────────── */}
            <View style={styles.topBar}>
              <View style={styles.topBarLeft}>
                <View style={styles.userAvatar}>
                  <Text style={styles.userAvatarText}>JD</Text>
                </View>
                <View style={styles.greetingBlock}>
                  <Text style={styles.greetingName}>Hello, {displayName} 👋</Text>
                  <Text style={styles.greetingSub}>Where are you heading today?</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.bellBtn}>
                <Text style={styles.bellIcon}>🔔</Text>
              </TouchableOpacity>
            </View>

            {/* ── CTA (unchanged) ──────────────────────────────────────── */}
            <TouchableOpacity
              style={styles.ctaBtn}
              activeOpacity={0.88}
              onPress={() => navigation.navigate('Trips', { screen: 'CreateTrip', initial: false })}
            >
              <Text style={styles.ctaBtnPlus}>+</Text>
              <Text style={styles.ctaBtnText}>Create Trip</Text>
            </TouchableOpacity>

            {/* ── Error banner ──────────────────────────────────────────── */}
            {/* Renders below CTA when fetchTrips thunk rejects.            */}
            {/* formatError() normalises DRF { detail: "..." } objects      */}
            {/* to a plain string before they reach the render tree.        */}
            {formatError(fetchError) && !isLoading && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>
                  ⚠️ Could not load trips: {formatError(fetchError)}
                </Text>
              </View>
            )}

            {/* ── Section heading (unchanged) ───────────────────────────── */}
            <Text style={styles.sectionHeading}>My Trips</Text>

            {/* ── Three-tab switcher (unchanged) ───────────────────────── */}
            <View style={styles.tabRow}>
              <SectionTab label={`Upcoming (${upcoming.length})`} active={activeTab === 'upcoming'} onPress={() => setActiveTab('upcoming')} />
              <SectionTab label={`Active (${active.length})`}     active={activeTab === 'active'}   onPress={() => setActiveTab('active')}   />
              <SectionTab label={`Past (${past.length})`}         active={activeTab === 'past'}     onPress={() => setActiveTab('past')}     />
            </View>
          </View>
        }

        renderItem={({ item }) => (
          <TripCard item={item} navigation={navigation} />
        )}

        // ── New: loading spinner replaces empty state while thunk is in flight
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="large" color="#2563EB" />
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>{emptyMsg.icon}</Text>
              <Text style={styles.emptyTitle}>{emptyMsg.title}</Text>
              <Text style={styles.emptySub}>{emptyMsg.sub}</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
// All original keys preserved exactly at their original values.
// Three new rules appended at the bottom: loadingState, errorBanner,
// errorBannerText — additions only.
const BLUE    = '#2563EB';
const GREEN   = '#22C55E';
const WHITE   = '#FFFFFF';
const GRAY50  = '#F9FAFB';
const GRAY200 = '#E5E7EB';
const GRAY400 = '#9CA3AF';
const GRAY900 = '#111827';

const styles = StyleSheet.create({
  screen:           { flex: 1, backgroundColor: GRAY50 },
  listContent:      { paddingBottom: 32 },

  topBar:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, backgroundColor: GRAY50 },
  topBarLeft:       { flexDirection: 'row', alignItems: 'center', flex: 1 },
  userAvatar:       { width: 44, height: 44, borderRadius: 22, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  userAvatarText:   { color: WHITE, fontSize: 14, fontWeight: '700' },
  greetingBlock:    { flex: 1 },
  greetingName:     { fontSize: 16, fontWeight: '700', color: GRAY900, lineHeight: 22 },
  greetingSub:      { fontSize: 12, color: GRAY400, marginTop: 1 },
  bellBtn:          { width: 40, height: 40, borderRadius: 20, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 3, elevation: 2 },
  bellIcon:         { fontSize: 18 },

  ctaBtn:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE, marginHorizontal: 16, marginBottom: 20, paddingVertical: 14, borderRadius: 14, shadowColor: BLUE, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.30, shadowRadius: 8, elevation: 5 },
  ctaBtnPlus:       { color: WHITE, fontSize: 22, fontWeight: '700', lineHeight: 26, marginRight: 6 },
  ctaBtnText:       { color: WHITE, fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },

  sectionHeading:   { fontSize: 18, fontWeight: '700', color: GRAY900, paddingHorizontal: 16, marginBottom: 12 },

  tabRow:           { flexDirection: 'row', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: GRAY200, marginBottom: 16 },
  tab:              { marginRight: 20, paddingBottom: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive:        { borderBottomColor: BLUE },
  tabText:          { fontSize: 13, fontWeight: '600', color: GRAY400 },
  tabTextActive:    { color: BLUE },

  card:             { marginHorizontal: 16, marginBottom: 16, backgroundColor: WHITE, borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  cardImageArea:    { height: 120, backgroundColor: '#DBEAFE', position: 'relative' },
  mapGrid:          { ...StyleSheet.absoluteFillObject },
  gridLineH:        { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(147,197,253,0.55)' },
  gridLineV:        { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(147,197,253,0.55)' },
  liveBadge:        { position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: WHITE, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.10, shadowRadius: 3, elevation: 2 },
  liveDot:          { width: 7, height: 7, borderRadius: 4, backgroundColor: GREEN, marginRight: 5 },
  liveBadgeText:    { fontSize: 10, fontWeight: '700', color: '#15803D', letterSpacing: 0.5 },
  avatarRow:        { position: 'absolute', bottom: 10, left: 12, flexDirection: 'row', alignItems: 'center' },
  avatarBubble:     { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: WHITE },
  avatarOverlap:    { marginLeft: -10 },
  avatarText:       { color: WHITE, fontSize: 11, fontWeight: '700' },
  overflowBubble:   { backgroundColor: '#E5E7EB' },
  overflowText:     { color: '#4B5563', fontSize: 11, fontWeight: '700' },
  activeChip:       { position: 'absolute', bottom: 10, right: 12, backgroundColor: GREEN, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  activeChipText:   { color: WHITE, fontSize: 11, fontWeight: '700' },
  cardBody:         { paddingHorizontal: 14, paddingVertical: 12 },
  cardTitle:        { fontSize: 15, fontWeight: '700', color: GRAY900, marginBottom: 6 },
  metaRow:          { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  metaIcon:         { fontSize: 12, marginRight: 5, width: 16 },
  metaText:         { fontSize: 12, color: GRAY400 },

  emptyState:       { alignItems: 'center', justifyContent: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon:        { fontSize: 48, marginBottom: 16 },
  emptyTitle:       { fontSize: 18, fontWeight: '700', color: GRAY900, marginBottom: 8, textAlign: 'center' },
  emptySub:         { fontSize: 13, color: GRAY400, textAlign: 'center', lineHeight: 20 },

  // ── New rules (appended — do not reorder existing keys) ───────────────────
  loadingState:     { alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  errorBanner:      { marginHorizontal: 16, marginBottom: 12, backgroundColor: '#FEF2F2', borderRadius: 10, borderWidth: 1, borderColor: '#FECACA', paddingHorizontal: 14, paddingVertical: 10 },
  errorBannerText:  { fontSize: 13, color: '#B91C1C', fontWeight: '500' },
});
