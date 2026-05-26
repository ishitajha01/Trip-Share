// src/screens/main/HomeScreen.jsx
// Intern 2 (I2) - Home Dashboard: shows active and past trips.

import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTrips } from '../../store/tripSlice';

// ── Small inline TripCard component ──────────────────────────────────────────
// Using inline instead of importing Card to stay self-contained; swap for
// <Card> from ../../components/ui/Card if your Card supports this layout.
const TripCard = ({ trip, onPress }) => {
  const isActive = trip.status === 'active';
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      {/* Status pill */}
      <View style={[styles.statusPill, isActive ? styles.pillActive : styles.pillPast]}>
        <Text style={styles.pillText}>{isActive ? 'ACTIVE' : 'PAST'}</Text>
      </View>

      <Text style={styles.cardTitle} numberOfLines={1}>
        {trip.name}
      </Text>
      <Text style={styles.cardDesc} numberOfLines={2}>
        {trip.description || 'No description provided.'}
      </Text>

      <View style={styles.cardMeta}>
        <Text style={styles.metaText}>📅 {trip.start_date} → {trip.end_date}</Text>
        <Text style={styles.metaText}>👥 {trip.members?.length ?? 0} members</Text>
      </View>
    </TouchableOpacity>
  );
};

// ── HomeScreen ────────────────────────────────────────────────────────────────
export default function HomeScreen({ navigation }) {
  const dispatch = useDispatch();
  const { trips, loading, error } = useSelector((state) => state.trips);

  // ── Data fetching on mount ────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchTrips());
  }, [dispatch]);

  // ── SOCKET.IO HOOK POINT ──────────────────────────────────────────────────
  // After the initial fetch, subscribe to a "trips_updated" room event so the
  // list auto-refreshes when a new trip is created by another member.
  //
  // Example (place inside a separate useEffect or a custom useSocket hook):
  //   useEffect(() => {
  //     socket.on('trips_updated', () => dispatch(fetchTrips()));
  //     return () => socket.off('trips_updated');
  //   }, []);
  // ─────────────────────────────────────────────────────────────────────────

  const onRefresh = useCallback(() => {
    dispatch(fetchTrips());
  }, [dispatch]);

  const handleTripPress = (trip) => {
    navigation.navigate('TripDetail', { tripId: trip.id });
  };

  const renderItem = ({ item }) => (
    <TripCard trip={item} onPress={() => handleTripPress(item)} />
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>🗺️</Text>
      <Text style={styles.emptyTitle}>No trips yet</Text>
      <Text style={styles.emptySubtitle}>
        Tap "Create Trip" above to start your first adventure.
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F1923" />

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>TripShare</Text>
        <Text style={styles.headerSubtitle}>Your journeys, all in one place.</Text>
      </View>

      {/* ── Create Trip CTA ─────────────────────────────────────────────── */}
      <TouchableOpacity
        style={styles.ctaButton}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('CreateTrip')}
      >
        <Text style={styles.ctaIcon}>＋</Text>
        <Text style={styles.ctaText}>Create New Trip</Text>
      </TouchableOpacity>

      {/* ── Error banner ────────────────────────────────────────────────── */}
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>
            ⚠️ {typeof error === 'string' ? error : 'Failed to load trips. Pull to refresh.'}
          </Text>
        </View>
      ) : null}

      {/* ── Loading overlay on first load ───────────────────────────────── */}
      {loading && trips.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4ECDC4" />
          <Text style={styles.loadingText}>Loading your trips…</Text>
        </View>
      ) : (
        <FlatList
          data={trips}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={onRefresh}
              tintColor="#4ECDC4"
              colors={['#4ECDC4']}
            />
          }
        />
      )}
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
  pillActive: '#1A3A2A',
  pillActiveText: '#4CAF50',
  pillPast: '#2A2A1A',
  pillPastText: '#FFC107',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  // Header
  header: {
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  // CTA Button
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  ctaIcon: {
    fontSize: 20,
    color: '#0F1923',
    fontWeight: '700',
    marginRight: 8,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F1923',
    letterSpacing: 0.3,
  },
  // Trip Card
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    marginBottom: 8,
  },
  pillActive: { backgroundColor: COLORS.pillActive },
  pillPast: { backgroundColor: COLORS.pillPast },
  pillText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: COLORS.pillActiveText,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  // List
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    flexGrow: 1,
  },
  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  // Empty
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyIcon: { fontSize: 52, marginBottom: 16 },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 32,
  },
  // Error
  errorBanner: {
    backgroundColor: '#3A1A1A',
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.accentAlt,
  },
  errorText: {
    color: '#FF9999',
    fontSize: 13,
  },
});
