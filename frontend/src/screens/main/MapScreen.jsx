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
import MapLibreGL from '@maplibre/maplibre-react-native';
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

MapLibreGL.setAccessToken(null);

const OSM_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
    },
  ],
};

const TEMP_TRIP_ID = 'dev-trip-001';

export default function MapScreen() {
  const dispatch = useDispatch();

  const [mapReady, setMapReady] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(null);
  const [error, setError] = useState(null);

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

      <MapLibreGL.MapView
        style={styles.map}
        styleJSON={JSON.stringify(OSM_STYLE)}
        onDidFinishLoadingMap={() => {
          console.log('MAP READY');
          setMapReady(true);
        }}
        logoEnabled={false}
        attributionEnabled={true}
      >
        <MapLibreGL.Camera
          defaultSettings={{
            centerCoordinate: [78.9629, 20.5937],
            zoomLevel: 4,
          }}
          centerCoordinate={
            currentLocation
              ? [currentLocation.longitude, currentLocation.latitude]
              : [78.9629, 20.5937]
          }
          zoomLevel={currentLocation ? 15 : 4}
          animationDuration={1000}
        />

        {/* ── Current User Marker ── */}
        {currentLocation && (
          <MapLibreGL.PointAnnotation
            id="userLocation"
            coordinate={[currentLocation.longitude, currentLocation.latitude]}
            title="You"
          >
            <View style={styles.userMarkerOuter}>
              <View style={styles.userMarkerInner} />
            </View>
          </MapLibreGL.PointAnnotation>
        )}
      </MapLibreGL.MapView>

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