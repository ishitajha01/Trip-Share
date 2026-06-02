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
import MapView, { UrlTile, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import { useSelector } from 'react-redux';

// ─── Constants ───────────────────────────────────────────────────────────────

// Default region used before GPS is available.
// Stage 3 will replace this with the live user position.
const DEFAULT_REGION = {
  latitude: 20.5937,
  longitude: 78.9629,
  latitudeDelta: 30,
  longitudeDelta: 30,
};

// OpenStreetMap tile URL.
// Using a standard OSM CDN — no API key required.
//const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

// ─── MapScreen ───────────────────────────────────────────────────────────────

export default function MapScreen() {
  const mapRef = useRef(null);

  // UI state
  const [mapReady, setMapReady] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(null); // null | 'granted' | 'denied'
  const [error, setError] = useState(null);

  // ── Redux state (stubbed for Stage 3/4 activation) ──
  // Stage 3: locationService will populate currentLocation
  // Stage 4: memberLocations will drive MemberMarker rendering
  const memberLocations = useSelector(
    (state) => state.location?.memberLocations ?? {}
  );
  const isTracking = useSelector(
    (state) => state.location?.isTracking ?? false
  );

  // ── Permission check on mount ──────────────────────────────────────────────
  // Stage 3 will move the actual GPS start into locationService.js.
  // Here we only check permission so the UI can reflect the correct state.
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        setPermissionStatus(status === 'granted' ? 'granted' : 'denied');
      } catch (err) {
        setError('Failed to request location permissions.');
        setPermissionStatus('denied');
      }
    })();
  }, []);

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleMapReady = () => {
    setMapReady(true);
  };

  const handleMapError = (e) => {
    setError('Map failed to load. Please try again.');
    console.warn('[MapScreen] Map error:', e);
  };

  // ── Render: permission denied ──────────────────────────────────────────────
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

  // ── Render: error ──────────────────────────────────────────────────────────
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

  // ── Render: main map ───────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" />

      {/* Loading overlay — shown until map signals ready */}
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
        showsUserLocation={false}   // Stage 3 will manage this via locationService
        showsMyLocationButton={false}
        showsCompass={true}
        showsScale={false}
        rotateEnabled={true}
        pitchEnabled={false}        // Keep flat — better for trip tracking UX
        zoomEnabled={true}
        scrollEnabled={true}
        loadingEnabled={true}
        loadingIndicatorColor="#4A90E2"
        loadingBackgroundColor="#1a1a2e"
      >
        {/* ── OpenStreetMap Tile Layer ──────────────────────────────────── */}
        
        {/*<UrlTile
          urlTemplate={OSM_TILE_URL}
          maximumZ={19}
          flipY={false}
          tileSize={256}
          shouldReplaceMapContent={false}
        />*/}

        {/* ── Stage 3 Integration Point ─────────────────────────────────
            Current user's location marker will be added here.
            locationService.js → Redux locationSlice → rendered here.
        ──────────────────────────────────────────────────────────────── */}

        {/* ── Stage 4 Integration Point ─────────────────────────────────
            Member markers rendered from Redux memberLocations:
            Object.entries(memberLocations).map(([userId, data]) => (
              <MemberMarker key={userId} userId={userId} data={data} />
            ))
        ──────────────────────────────────────────────────────────────── */}
      </MapView>

      {/* ── Debug pill — remove before production ─────────────────────── */}
      {__DEV__ && mapReady && (
        <View style={styles.debugPill}>
          <Text style={styles.debugText}>
            OSM ✓ {isTracking ? '· GPS ON' : '· GPS OFF'}
          </Text>
        </View>
      )}
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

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

  // Loading overlay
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

  // Permission / error state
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

  // Dev debug pill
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