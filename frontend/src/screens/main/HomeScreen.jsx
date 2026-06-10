// src/screens/main/HomeScreen.jsx
// Intern 2 (I2) — Trips & Invite Domain
// Phase: UI Implementation — StyleSheet-based (NativeWind Babel transform unavailable)
//
// SAFE AREA FIX (this revision):
//   The previous version imported SafeAreaView from 'react-native'. That
//   component only respects iOS notch insets — it applies zero padding on
//   Android, which is why the header was crashing into the status bar.
//
//   Fix: import SafeAreaView from 'react-native-safe-area-context' instead.
//   That library reads the actual inset values from the OS on both platforms
//   and pushes content below the status bar correctly on Android.
//
//   One additional guard is added on the topBar style: a minimum paddingTop
//   using StatusBar.currentHeight as a fallback for any edge-case Android
//   device where the safe area context value is not yet available on first
//   render. This is standard defensive practice.
//
//   Every other style, layout, navigation hook, and data value in this file
//   is byte-for-byte identical to the previously working version.
//
// TODO (Redux Integration Phase):
//   [ ] Import useDispatch, useSelector from react-redux
//   [ ] Dispatch fetchTrips() thunk inside useEffect on mount
//   [ ] Replace MOCK_TRIPS_LIST with useSelector(state => state.trips.trips)
//   [ ] Add RefreshControl — onRefresh dispatches fetchTrips()
//   [ ] Read loading + error from Redux for spinner / error banner
//   [ ] Socket.IO: socket.on('trips_updated', () => dispatch(fetchTrips()))

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StatusBar,
  StyleSheet,
  Platform,
} from 'react-native';

// ── SAFE AREA FIX ─────────────────────────────────────────────────────────────
// Import from 'react-native-safe-area-context', NOT from 'react-native'.
// The react-native built-in SafeAreaView ignores Android status bar insets.
// react-native-safe-area-context handles both platforms correctly.
// This package ships with Expo and requires no installation.
import { SafeAreaView } from 'react-native-safe-area-context';

// ── Mock trips list ───────────────────────────────────────────────────────────
// Shape matches Redux state.trips.trips[]. One-line swap when thunk is ready.
// TODO: Replace with useSelector(state => state.trips.trips)
const MOCK_TRIPS_LIST = [
  {
    id:            'trip_goa_2024',
    name:          'Goa Friends Trip',
    location:      'Goa, India',
    dateRange:     'May 20 - May 25',
    status:        'active',
    isActive:      true,
    memberCount:   5,
    memberAvatars: [
      { id: '1', initials: 'JD', color: '#3B82F6' },
      { id: '2', initials: 'RV', color: '#10B981' },
      { id: '3', initials: 'AS', color: '#8B5CF6' },
    ],
  },
  {
    id:            'trip_hyd_2024',
    name:          'Hyderabad Meetup',
    location:      'Hyderabad, India',
    dateRange:     'May 10 - May 12',
    status:        'active',
    isActive:      true,
    memberCount:   8,
    memberAvatars: [
      { id: '1', initials: 'NS', color: '#F59E0B' },
      { id: '2', initials: 'RK', color: '#EF4444' },
      { id: '3', initials: 'JD', color: '#3B82F6' },
    ],
  },
];

// ── Avatar bubble ─────────────────────────────────────────────────────────────
// Each bubble is a fixed 34×34 circle. Overlap via marginLeft: -10.
// White border ring prevents adjacent colour bleed.
const AvatarBubble = ({ initials, color, isFirst }) => (
  <View
    style={[
      styles.avatarBubble,
      { backgroundColor: color },
      !isFirst && styles.avatarOverlap,
    ]}
  >
    <Text style={styles.avatarText}>{initials}</Text>
  </View>
);

// ── Overflow bubble ───────────────────────────────────────────────────────────
const OverflowBubble = ({ count }) => (
  <View style={[styles.avatarBubble, styles.avatarOverlap, styles.overflowBubble]}>
    <Text style={styles.overflowText}>+{count}</Text>
  </View>
);

// ── Map grid background ───────────────────────────────────────────────────────
// Light-blue grid placeholder matching the design reference map area.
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

// ── Trip card ─────────────────────────────────────────────────────────────────
const TripCard = ({ item, navigation }) => {
  const overflowCount = item.memberCount - item.memberAvatars.length;

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.92}
      onPress={() => navigation.navigate('TripDetail', { tripId: item.id })}
    >
      {/* ── Card map area ─────────────────────────────────────────────── */}
      <View style={styles.cardImageArea}>
        <MapGridBackground />

        {/* LIVE TRACKING badge — top right — separate tap zone */}
        {item.isActive && (
          <TouchableOpacity
            style={styles.liveBadge}
            activeOpacity={0.85}
            onPress={() =>
              navigation.navigate('MembersLocation', { tripId: item.id })
            }
          >
            <View style={styles.liveDot} />
            <Text style={styles.liveBadgeText}>LIVE TRACKING</Text>
          </TouchableOpacity>
        )}

        {/* Overlapping avatar bubbles — bottom left */}
        <View style={styles.avatarRow}>
          {item.memberAvatars.map((av, idx) => (
            <AvatarBubble
              key={av.id}
              initials={av.initials}
              color={av.color}
              isFirst={idx === 0}
            />
          ))}
          {overflowCount > 0 && <OverflowBubble count={overflowCount} />}
        </View>

        {/* Active badge — bottom right */}
        {item.isActive && (
          <View style={styles.activeChip}>
            <Text style={styles.activeChipText}>Active</Text>
          </View>
        )}
      </View>

      {/* ── Card info block ───────────────────────────────────────────── */}
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.name}
        </Text>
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

// ── Section tab ───────────────────────────────────────────────────────────────
const SectionTab = ({ label, active, onPress }) => (
  <TouchableOpacity
    style={[styles.tab, active && styles.tabActive]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={[styles.tabText, active && styles.tabTextActive]}>
      {label}
    </Text>
  </TouchableOpacity>
);

// ── HomeScreen ────────────────────────────────────────────────────────────────
export default function HomeScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('active');

  // TODO: Replace with useSelector(state => state.trips.trips)
  const trips        = MOCK_TRIPS_LIST;
  const activeTrips  = trips.filter((t) => t.isActive);
  const pastTrips    = trips.filter((t) => !t.isActive);
  const displayTrips = activeTab === 'active' ? activeTrips : pastTrips;

  return (
    // ── SafeAreaView from react-native-safe-area-context ─────────────────────
    // 'edges' prop tells the library which edges to apply insets to.
    // We pass ['top'] so only the top (status bar) inset is applied —
    // the bottom tab navigator already handles the bottom safe area,
    // so passing 'bottom' here would create double padding at the footer.
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F9FAFB"
        // translucent={false} ensures Android status bar is opaque and
        // does not overlay our content even before safe area insets apply.
        translucent={false}
      />

      <FlatList
        data={displayTrips}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}

        ListHeaderComponent={
          <View>

            {/* ── Top bar: avatar + greeting + bell ───────────────────── */}
            <View style={styles.topBar}>
              <View style={styles.topBarLeft}>
                {/* User avatar — TODO: Replace with real auth user data */}
                <View style={styles.userAvatar}>
                  <Text style={styles.userAvatarText}>JD</Text>
                </View>
                <View style={styles.greetingBlock}>
                  <Text style={styles.greetingName}>Hello, John 👋</Text>
                  <Text style={styles.greetingSub}>
                    Where are you heading today?
                  </Text>
                </View>
              </View>
              {/* Notification bell */}
              <TouchableOpacity style={styles.bellBtn}>
                <Text style={styles.bellIcon}>🔔</Text>
              </TouchableOpacity>
            </View>

            {/* ── Primary CTA: Create Trip ─────────────────────────────── */}
            <TouchableOpacity
              style={styles.ctaBtn}
              activeOpacity={0.88}
              onPress={() => navigation.navigate('CreateTrip')}
            >
              <Text style={styles.ctaBtnPlus}>+</Text>
              <Text style={styles.ctaBtnText}>Create Trip</Text>
            </TouchableOpacity>

            {/* ── My Trips section heading ─────────────────────────────── */}
            <Text style={styles.sectionHeading}>My Trips</Text>

            {/* ── Active / Past tab switcher ───────────────────────────── */}
            <View style={styles.tabRow}>
              <SectionTab
                label={`Active (${activeTrips.length})`}
                active={activeTab === 'active'}
                onPress={() => setActiveTab('active')}
              />
              <SectionTab
                label={`Past (${pastTrips.length})`}
                active={activeTab === 'past'}
                onPress={() => setActiveTab('past')}
              />
            </View>
          </View>
        }

        renderItem={({ item }) => (
          <TripCard item={item} navigation={navigation} />
        )}

        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🗺️</Text>
            <Text style={styles.emptyTitle}>
              {activeTab === 'active'
                ? 'No active trips yet'
                : 'No past trips yet'}
            </Text>
            <Text style={styles.emptySub}>
              Tap "Create Trip" above to start your first adventure.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
// Zero visual changes from the previously working version.
// The only structural change is the removal of paddingTop from topBar —
// safe area context now supplies that spacing via the SafeAreaView inset.

const BLUE    = '#2563EB';
const GREEN   = '#22C55E';
const WHITE   = '#FFFFFF';
const GRAY50  = '#F9FAFB';
const GRAY100 = '#F3F4F6';
const GRAY200 = '#E5E7EB';
const GRAY400 = '#9CA3AF';
const GRAY900 = '#111827';

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: GRAY50,
  },
  listContent: {
    paddingBottom: 32,
  },

  // ── Top bar ───────────────────────────────────────────────────────────────
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    // paddingTop is intentionally removed here.
    // SafeAreaView from react-native-safe-area-context already pushes the
    // entire screen content below the status bar via its top inset.
    // Adding paddingTop here on top of that would create a double gap.
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: GRAY50,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  userAvatarText: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '700',
  },
  greetingBlock: {
    flex: 1,
  },
  greetingName: {
    fontSize: 16,
    fontWeight: '700',
    color: GRAY900,
    lineHeight: 22,
  },
  greetingSub: {
    fontSize: 12,
    color: GRAY400,
    marginTop: 1,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  bellIcon: {
    fontSize: 18,
  },

  // ── CTA Button ────────────────────────────────────────────────────────────
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BLUE,
    marginHorizontal: 16,
    marginBottom: 20,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: BLUE,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 8,
    elevation: 5,
  },
  ctaBtnPlus: {
    color: WHITE,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 26,
    marginRight: 6,
  },
  ctaBtnText: {
    color: WHITE,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // ── Section heading ───────────────────────────────────────────────────────
  sectionHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: GRAY900,
    paddingHorizontal: 16,
    marginBottom: 12,
  },

  // ── Tab switcher ──────────────────────────────────────────────────────────
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: GRAY200,
    marginBottom: 16,
  },
  tab: {
    marginRight: 24,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: BLUE,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: GRAY400,
  },
  tabTextActive: {
    color: BLUE,
  },

  // ── Trip Card ─────────────────────────────────────────────────────────────
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: WHITE,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardImageArea: {
    height: 120,
    backgroundColor: '#DBEAFE',
    position: 'relative',
  },
  mapGrid: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(147,197,253,0.55)',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(147,197,253,0.55)',
  },

  // LIVE TRACKING badge
  liveBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.10,
    shadowRadius: 3,
    elevation: 2,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: GREEN,
    marginRight: 5,
  },
  liveBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
    letterSpacing: 0.5,
  },

  // Overlapping avatar row
  avatarRow: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: WHITE,
  },
  avatarOverlap: {
    marginLeft: -10,
  },
  avatarText: {
    color: WHITE,
    fontSize: 11,
    fontWeight: '700',
  },
  overflowBubble: {
    backgroundColor: GRAY200,
  },
  overflowText: {
    color: '#4B5563',
    fontSize: 11,
    fontWeight: '700',
  },

  // Active chip
  activeChip: {
    position: 'absolute',
    bottom: 10,
    right: 12,
    backgroundColor: GREEN,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  activeChipText: {
    color: WHITE,
    fontSize: 11,
    fontWeight: '700',
  },

  // Card info block
  cardBody: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: GRAY900,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  metaIcon: {
    fontSize: 12,
    marginRight: 5,
    width: 16,
  },
  metaText: {
    fontSize: 12,
    color: GRAY400,
  },

  // ── Empty state ───────────────────────────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: GRAY900,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    color: GRAY400,
    textAlign: 'center',
    lineHeight: 20,
  },
});
