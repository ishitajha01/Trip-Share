// src/screens/main/TripsScreen.jsx
// Intern 2 (I2) — Trips & Invite Domain
// Phase: UI Implementation — StyleSheet-based (NativeWind Babel transform unavailable)
//
// WHY StyleSheet INSTEAD OF className:
//   Same reason as HomeScreen — NativeWind className is not being processed
//   by the Babel transform in this Expo SDK 55/56 environment. StyleSheet
//   produces the identical visual output reliably across all environments.
//
// TODO (Redux Integration Phase):
//   [ ] Import useDispatch, useSelector from react-redux
//   [ ] Dispatch fetchTrips() thunk on mount via useEffect
//   [ ] Replace MOCK_ALL_TRIPS with useSelector(state => state.trips.trips)
//   [ ] Add RefreshControl for pull-to-refresh
//   [ ] Read loading + error from Redux for spinner / error banner

import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTrips } from '../../store/tripSlice';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  StatusBar,
  StyleSheet,
} from 'react-native';

// ── Mock all trips ────────────────────────────────────────────────────────────
// Covers active + past to power both tab views.
// TODO: Replace with useSelector(state => state.trips.trips)
const MOCK_ALL_TRIPS = [
  {
    id:            'trip_goa_2024',
    name:          'Goa Friends Trip',
    location:      'Goa, India',
    dateRange:     'May 20 - May 25, 2024',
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
    dateRange:     'May 10 - May 12, 2024',
    status:        'active',
    isActive:      true,
    memberCount:   8,
    memberAvatars: [
      { id: '1', initials: 'NS', color: '#F59E0B' },
      { id: '2', initials: 'RK', color: '#EF4444' },
      { id: '3', initials: 'JD', color: '#3B82F6' },
    ],
  },
  {
    id:            'trip_mum_2023',
    name:          'Mumbai Weekend',
    location:      'Mumbai, India',
    dateRange:     'Dec 15 - Dec 17, 2023',
    status:        'past',
    isActive:      false,
    memberCount:   4,
    memberAvatars: [
      { id: '1', initials: 'JD', color: '#3B82F6' },
      { id: '2', initials: 'RV', color: '#10B981' },
    ],
  },
  {
    id:            'trip_del_2023',
    name:          'Delhi Diwali',
    location:      'New Delhi, India',
    dateRange:     'Nov 10 - Nov 14, 2023',
    status:        'past',
    isActive:      false,
    memberCount:   6,
    memberAvatars: [
      { id: '1', initials: 'AS', color: '#8B5CF6' },
      { id: '2', initials: 'NS', color: '#F59E0B' },
    ],
  },
  {
    id:            'trip_ban_2023',
    name:          'Bangalore Tech Trip',
    location:      'Bangalore, India',
    dateRange:     'Sep 5 - Sep 8, 2023',
    status:        'past',
    isActive:      false,
    memberCount:   3,
    memberAvatars: [
      { id: '1', initials: 'RK', color: '#EF4444' },
    ],
  },
];

// ── Avatar bubble ─────────────────────────────────────────────────────────────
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

const OverflowBubble = ({ count }) => (
  <View style={[styles.avatarBubble, styles.avatarOverlap, styles.overflowBubble]}>
    <Text style={styles.overflowText}>+{count}</Text>
  </View>
);

// ── Trip row card ─────────────────────────────────────────────────────────────
// Horizontal card with coloured left band, info block, and avatar bubbles row.
const TripRowCard = ({ item, navigation }) => {
  const overflowCount = item.memberCount - item.memberAvatars.length;

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.90}
      onPress={() => navigation.navigate('TripDetail', { tripId: item.id })}
    >
      {/* Coloured left accent band */}
      <View
        style={[
          styles.cardAccent,
          { backgroundColor: item.isActive ? '#2563EB' : '#D1D5DB' },
        ]}
      />

      {/* Card body */}
      <View style={styles.cardBody}>

        {/* Top row: trip name + status badge */}
        <View style={styles.cardTopRow}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.name}
          </Text>
          <View
            style={[
              styles.statusBadge,
              item.isActive ? styles.statusBadgeActive : styles.statusBadgePast,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                item.isActive
                  ? styles.statusBadgeTextActive
                  : styles.statusBadgeTextPast,
              ]}
            >
              {item.isActive ? 'Active' : 'Past'}
            </Text>
          </View>
        </View>

        {/* Location row */}
        <View style={styles.metaRow}>
          <Text style={styles.metaIcon}>📍</Text>
          <Text style={styles.metaText}>{item.location}</Text>
        </View>

        {/* Date row */}
        <View style={styles.metaRow}>
          <Text style={styles.metaIcon}>📅</Text>
          <Text style={styles.metaText}>{item.dateRange}</Text>
        </View>

        {/* Bottom row: avatar bubbles + live shortcut */}
        <View style={styles.cardBottomRow}>

          {/* Overlapping avatar bubbles */}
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

          {/* Live shortcut — only for active trips */}
          {item.isActive && (
            <TouchableOpacity
              style={styles.liveChip}
              activeOpacity={0.80}
              onPress={() =>
                navigation.navigate('MembersLocation', { tripId: item.id })
              }
            >
              <View style={styles.liveDot} />
              <Text style={styles.liveChipText}>Live</Text>
            </TouchableOpacity>
          )}

        </View>
      </View>
    </TouchableOpacity>
  );
};

// ── Tab button ────────────────────────────────────────────────────────────────
const TabBtn = ({ label, active, onPress }) => (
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

// ── TripsScreen ───────────────────────────────────────────────────────────────
export default function TripsScreen({ navigation }) {
  const dispatch = useDispatch();
  const allTrips = useSelector((state) => state.trips.trips);
  useFocusEffect(useCallback(() => { dispatch(fetchTrips()); }, [dispatch]));
  const [activeTab, setActiveTab] = useState('active');

  // TODO: Replace with useSelector(state => state.trips.trips)
  const activeTrips = allTrips.filter((t) => t.isActive);
  const pastTrips   = allTrips.filter((t) => !t.isActive);
  const displayTrips = activeTab === 'active' ? activeTrips : pastTrips;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <FlatList
        data={displayTrips}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}

        ListHeaderComponent={
          <View style={styles.header}>

            {/* ── Screen title + quick-add button ─────────────────────── */}
            <View style={styles.titleRow}>
              <Text style={styles.screenTitle}>My Trips</Text>
              <TouchableOpacity
                style={styles.addBtn}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('CreateTrip')}
              >
                <Text style={styles.addBtnText}>+</Text>
              </TouchableOpacity>
            </View>

            {/* ── Active / Past tab switcher ───────────────────────────── */}
            <View style={styles.tabRow}>
              <TabBtn
                label={`Active (${activeTrips.length})`}
                active={activeTab === 'active'}
                onPress={() => setActiveTab('active')}
              />
              <TabBtn
                label={`Past (${pastTrips.length})`}
                active={activeTab === 'past'}
                onPress={() => setActiveTab('past')}
              />
            </View>

          </View>
        }

        renderItem={({ item }) => (
          <TripRowCard item={item} navigation={navigation} />
        )}

        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>
              {activeTab === 'active' ? '🗺️' : '📁'}
            </Text>
            <Text style={styles.emptyTitle}>
              {activeTab === 'active'
                ? 'No active trips'
                : 'No past trips yet'}
            </Text>
            <Text style={styles.emptySub}>
              {activeTab === 'active'
                ? 'Create a new trip to get started.'
                : 'Completed trips will appear here.'}
            </Text>
            {activeTab === 'active' && (
              <TouchableOpacity
                style={styles.emptyCtaBtn}
                onPress={() => navigation.navigate('CreateTrip')}
              >
                <Text style={styles.emptyCtaText}>+ Create Trip</Text>
              </TouchableOpacity>
            )}
          </View>
        }

        // Quick nav footer — dev convenience links; remove before production
        ListFooterComponent={
          <View style={styles.quickNav}>
            <Text style={styles.quickNavLabel}>QUICK NAV</Text>
            {[
              { label: '+ Join a Trip',      screen: 'JoinTrip'        },
              { label: '📍 Members Location', screen: 'MembersLocation' },
              { label: '✓ Trip Ended',       screen: 'TripEnded'       },
            ].map(({ label, screen }, idx, arr) => (
              <TouchableOpacity
                key={screen}
                style={[
                  styles.quickNavRow,
                  idx < arr.length - 1 && styles.quickNavRowBorder,
                ]}
                onPress={() => navigation.navigate(screen)}
              >
                <Text style={styles.quickNavRowText}>{label}</Text>
                <Text style={styles.quickNavChevron}>›</Text>
              </TouchableOpacity>
            ))}
          </View>
        }
      />
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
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

  // ── Header ────────────────────────────────────────────────────────────────
  header: {
    backgroundColor: WHITE,
    paddingTop: 8,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: GRAY200,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: GRAY900,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: BLUE,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  addBtnText: {
    color: WHITE,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 26,
    marginTop: -1,
  },

  // ── Tab switcher ──────────────────────────────────────────────────────────
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: GRAY100,
  },
  tab: {
    marginRight: 24,
    paddingVertical: 10,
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

  // ── Trip row card ─────────────────────────────────────────────────────────
  card: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: WHITE,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  cardAccent: {
    width: 4,
  },
  cardBody: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: GRAY900,
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  statusBadgeActive: {
    backgroundColor: '#DCFCE7',
  },
  statusBadgePast: {
    backgroundColor: GRAY100,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusBadgeTextActive: {
    color: '#15803D',
  },
  statusBadgeTextPast: {
    color: GRAY400,
  },

  // Meta rows
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  metaIcon: {
    fontSize: 11,
    marginRight: 5,
    width: 15,
  },
  metaText: {
    fontSize: 12,
    color: GRAY400,
  },

  // Card bottom row
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },

  // Overlapping avatar bubbles
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBubble: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: WHITE,
  },
  avatarOverlap: {
    marginLeft: -8,
  },
  avatarText: {
    color: WHITE,
    fontSize: 10,
    fontWeight: '700',
  },
  overflowBubble: {
    backgroundColor: GRAY200,
  },
  overflowText: {
    color: '#4B5563',
    fontSize: 10,
    fontWeight: '700',
  },

  // Live chip
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: GREEN,
    marginRight: 4,
  },
  liveChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#15803D',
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
    fontSize: 17,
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
  emptyCtaBtn: {
    marginTop: 20,
    backgroundColor: BLUE,
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  emptyCtaText: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '700',
  },

  // ── Quick nav footer ──────────────────────────────────────────────────────
  quickNav: {
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: WHITE,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: GRAY200,
  },
  quickNavLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: GRAY400,
    letterSpacing: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  quickNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  quickNavRowBorder: {
    borderTopWidth: 1,
    borderTopColor: GRAY100,
  },
  quickNavRowText: {
    fontSize: 14,
    color: BLUE,
    fontWeight: '500',
  },
  quickNavChevron: {
    fontSize: 18,
    color: GRAY200,
  },
});
