// frontend/src/screens/main/MapScreen.jsx

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
  StatusBar,
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import { useSelector, useDispatch } from 'react-redux';
import {
  selectCurrentLocation,
  selectIsTracking,
  selectMemberLocations,
} from '../../store/locationSlice';
import {
  initLocationService,
  startLocationTracking,
  stopLocationTracking,
} from '../../services/locationService';

// ─── Constants ───────────────────────────────────────────────────────────────

const DEFAULT_REGION = {
  latitude: 20.5937,
  longitude: 78.9629,
  latitudeDelta: 30,
  longitudeDelta: 30,
};

// Placeholder tripId until i2 integration in Stage 5
const TEMP_TRIP_ID = 'dev-trip-001';

// ─── MapScreen ───────────────────────────────────────────────────────────────

export default function MapScreen() {
  const mapRef = useRef(null);
  const dispatch = useDispatch();

  const [mapReady, setMapReady] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(null);
  const [error, setError] = useState(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  const currentLocation = useSelector(selectCurrentLocation);
  const isTracking = useSelector(selectIsTracking);
  const memberLocations = useSelector(selectMemberLocations);

  useEffect(() => {
    initLocationService(dispatch);

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setPermissionStatus('denied');
          return;
        }
        setPermissionStatus('granted');
        await startLocationTracking(TEMP_TRIP_ID);
      } catch (err) {
        setError('Failed to start location tracking.');
        console.error('[MapScreen] Init error:', err);
      }
    })();

    return () => {
      stopLocationTracking();
    };
  }, []);

  useEffect(() => {
    if (currentLocation && mapReady && !hasAnimated) {
      mapRef.current?.animateToRegion(
        {
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        1000
      );
      setHasAnimated(true);
    }
  }, [currentLocation, mapReady]);

  const handleMapReady = () => setMapReady(true);

  const handleMapError = (e) => {
    setError('Map failed to load. Please try again.');
    console.warn('[MapScreen] Map error:', e);
  };

  if (permissionStatus === 'denied') {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.iconText}>📍</Text>
        <Text style={styles.stateTitle}>Location Access Required</Text>
        <Text style={styles.stateMessage}>
          TripShare needs location permission to show you and your trip members
          on the map. Please enable it in your device settings.
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.iconText}>⚠️</Text>
        <Text style={styles.stateTitle}>Something went wrong</Text>
        <Text style={styles.stateMessage}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => setError(null)}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" />

      {!mapReady && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#4A90E2" />
          <Text style={styles.loadingText}>Loading map…</Text>
        </View>
      )}

      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={DEFAULT_REGION}
        onMapReady={handleMapReady}
        onError={handleMapError}
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={true}
        rotateEnabled={true}
        pitchEnabled={false}
        zoomEnabled={true}
        scrollEnabled={true}
        loadingEnabled={true}
        loadingIndicatorColor="#4A90E2"
        loadingBackgroundColor="#1a1a2e"
      >
        {/* ── Current User Marker ───────────────────────────────────────── */}
        {currentLocation && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
            }}
            title="You"
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.userMarkerOuter}>
              <View style={styles.userMarkerInner} />
            </View>
          </Marker>
        )}

        {/* ── Stage 4 Integration Point ─────────────────────────────────
            Object.entries(memberLocations).map(([userId, data]) => (
              <MemberMarker key={userId} userId={userId} data={data} />
            ))
        ──────────────────────────────────────────────────────────────── */}
      </MapView>

      {__DEV__ && mapReady && (
        <View style={styles.debugPill}>
          <Text style={styles.debugText}>
            {isTracking ? '📍 GPS ON' : '⏸ GPS OFF'}
            {currentLocation
              ? `  ${currentLocation.latitude.toFixed(4)}, ${currentLocation.longitude.toFixed(4)}`
              : '  waiting...'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  map: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 12,
    color: '#8899aa',
    fontSize: 14,
    fontFamily: Platform.OS === 'android' ? 'sans-serif-light' : 'Helvetica Neue',
    letterSpacing: 0.5,
  },
  centeredContainer: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  iconText: {
    fontSize: 48,
    marginBottom: 16,
  },
  stateTitle: {
    color: '#e8eaf0',
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  stateMessage: {
    color: '#8899aa',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  retryButton: {
    marginTop: 24,
    backgroundColor: '#4A90E2',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 24,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  userMarkerOuter: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(74, 144, 226, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#4A90E2',
  },
  userMarkerInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#4A90E2',
  },
  debugPill: {
    position: 'absolute',
    top: 52,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
  },
  debugText: {
    color: '#7fff7f',
    fontSize: 11,
    fontFamily: Platform.OS === 'android' ? 'monospace' : 'Courier',
    letterSpacing: 0.3,
  },
});