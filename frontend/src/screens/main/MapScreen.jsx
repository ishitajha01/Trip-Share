// frontend/src/screens/main/MapScreen.jsx

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Platform,
  StatusBar,
} from 'react-native';
import * as MapLibreGL from '@maplibre/maplibre-react-native';
const MapView = MapLibreGL.Map;
const Camera = MapLibreGL.Camera;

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

const OSM_STYLE_URL = {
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
      id: 'osm',
      type: 'raster',
      source: 'osm',
    },
  ],
};

// Hyderabad default — used only until GPS resolves
const DEFAULT_COORDS = [78.4867, 17.3850];
const DEFAULT_ZOOM = 13;
const TEMP_TRIP_ID = 'dev-trip-001';

const DEMO_MEMBERS = [
  { id: '1', name: 'Person 1', isOnline: true, latitude: 17.462135, longitude: 78.298677 },
  { id: '2', name: 'Person 2', isOnline: true, latitude: 17.461418, longitude: 78.311380 },
];

// ─── MapScreen ───────────────────────────────────────────────────────────────

export default function MapScreen() {
  const dispatch = useDispatch();
  const cameraRef = useRef(null);

  const [mapReady, setMapReady] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(DEFAULT_ZOOM);

  const currentLocation = useSelector(selectCurrentLocation);
  const isTracking = useSelector(selectIsTracking);
  const memberLocations = useSelector(selectMemberLocations);

  // ── Boot: request permission + start tracking ─────────────────────────────
  useEffect(() => {
    initLocationService(dispatch);
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setPermissionStatus('denied'); return; }
      setPermissionStatus('granted');
      await startLocationTracking(TEMP_TRIP_ID);
    })();
    return () => stopLocationTracking();
  }, []);

  // ── FIX 1: Fly to current location the first time GPS resolves ────────────
  const hasFlewToUser = useRef(false);
  useEffect(() => {
    if (currentLocation && mapReady && !hasFlewToUser.current) {
      hasFlewToUser.current = true;
      cameraRef.current?.flyTo({
        center: [currentLocation.longitude, currentLocation.latitude],
        duration: 800,
      });
    }
  }, [currentLocation, mapReady]);

  const handleRecenter = () => {
    if (!currentLocation || !mapReady) return;
    cameraRef.current?.flyTo({
      center: [currentLocation.longitude, currentLocation.latitude],
      duration: 600,
    });
  };

  const handleZoomIn = () => {
    if (!mapReady) return;
    const nextZoom = Math.min(zoomLevel + 1, 18);
    setZoomLevel(nextZoom);
    cameraRef.current?.zoomTo(nextZoom, { duration: 300 });
  };

  const handleZoomOut = () => {
    if (!mapReady) return;
    const nextZoom = Math.max(zoomLevel - 1, 3);
    setZoomLevel(nextZoom);
    cameraRef.current?.zoomTo(nextZoom, { duration: 300 });
  };

  // ── Permission denied screen ──────────────────────────────────────────────
  if (permissionStatus === 'denied') {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.iconText}>📍</Text>
        <Text style={styles.stateTitle}>Location Access Required</Text>
        <Text style={styles.stateMessage}>
          TripShare needs location permission to show you and your trip members on the map.
        </Text>
      </View>
    );
  }

  const onlineMembersCount = DEMO_MEMBERS.filter(m => m.isOnline).length + 1;

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" />

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Text style={styles.tripName}>TripShare</Text>
        <Text style={styles.membersOnline}>{onlineMembersCount} Members Online</Text>
      </View>

      {/* ── Map ──────────────────────────────────────────────────────────── */}
      <MapView
        style={styles.map}
        mapStyle={OSM_STYLE_URL}
        onDidFinishLoadingMap={() => {
          console.log('[Map] Loaded successfully');
          setMapReady(true);
        }}
        onDidFailLoadingMap={(e) => console.log('[Map] Failed:', JSON.stringify(e))}
        compass={false}
        touchRotate={false}
        touchPitch={false}
        dragPan={true}
        touchZoom={true}
        attribution={false}
        logo={false}
        // NOTE: This map is fixed to vertical axis and won't allow pitch/rotation gestures.
      >
        {/* Camera starts at the current location when available, otherwise it falls back to a default. */}
        <Camera
          ref={cameraRef}
          initialViewState={{
            center: currentLocation ? [currentLocation.longitude, currentLocation.latitude] : DEFAULT_COORDS,
            zoom: DEFAULT_ZOOM,
            pitch: 0,
            bearing: 0,
          }}
          maxBounds={[-180, -85, 180, 85]}
          minZoom={3}
          maxZoom={18}
        />

        {/* MapLibre has no PointAnnotation export in this version; use Marker instead */}
        {mapReady && currentLocation && (
          <MapLibreGL.Marker
            id="current-user"
            lngLat={[currentLocation.longitude, currentLocation.latitude]}
            anchor="center"
          >
            <View style={styles.youWrapper}>
              <View style={styles.youOuter}>
                <View style={styles.youInner} />
              </View>
              <Text style={styles.youLabel}>You</Text>
            </View>
          </MapLibreGL.Marker>
        )}

        {mapReady && DEMO_MEMBERS.map(member => (
          <MapLibreGL.Marker
            key={member.id}
            id={`member-${member.id}`}
            lngLat={[member.longitude, member.latitude]}
            anchor="bottom"
          >
            <View style={styles.avatarWrapper}>
              <View style={[styles.avatar, member.isOnline ? styles.online : styles.offline]}>
                <Text style={styles.initial}>{member.name[0].toUpperCase()}</Text>
              </View>
              {member.isOnline && <View style={styles.onlineDot} />}
              <Text style={styles.memberName}>{member.name}</Text>
            </View>
          </MapLibreGL.Marker>
        ))}

        {/* ── Stage 4 Integration Point ───────────────────────────────────
            Object.entries(memberLocations).map(([userId, data]) => (
              <MemberMarker key={userId} userId={userId} data={data} />
            ))
        ────────────────────────────────────────────────────────────────── */}
      </MapView>

      {/* ── Zoom + Recenter Controls ──────────────────────────────────────── */}
      <View style={styles.zoomControls}>
        <TouchableOpacity style={styles.zoomBtn} onPress={handleZoomIn}>
          <Text style={styles.zoomText}>+</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.zoomBtn} onPress={handleZoomOut}>
          <Text style={styles.zoomText}>−</Text>
        </TouchableOpacity>
        {/* FIX 3: now calls flyTo directly; dims when GPS not yet resolved */}
        <TouchableOpacity
          style={[styles.zoomBtn, !currentLocation && styles.zoomBtnDisabled]}
          onPress={handleRecenter}
          disabled={!currentLocation}
        >
          <Text style={styles.zoomText}>◎</Text>
        </TouchableOpacity>
      </View>

      {/* ── Debug pill ───────────────────────────────────────────────────── */}
      {__DEV__ && (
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
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: 20,
    zIndex: 10,
    elevation: 4,
  },
  tripName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  membersOnline: {
    fontSize: 13,
    color: '#4CAF50',
    marginTop: 2,
  },
  youWrapper: {
    alignItems: 'center',
  },
  youOuter: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(74, 144, 226, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#4A90E2',
  },
  youInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#4A90E2',
  },
  youLabel: {
    marginTop: 4,
    fontSize: 11,
    color: '#1a1a2e',
    fontWeight: '600',
    backgroundColor: 'white',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  avatarWrapper: {
    alignItems: 'center',
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    elevation: 4,
  },
  online: { backgroundColor: '#4A90E2' },
  offline: { backgroundColor: '#9E9E9E' },
  initial: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  onlineDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: 'white',
  },
  memberName: {
    marginTop: 4,
    fontSize: 11,
    color: '#1a1a2e',
    fontWeight: '600',
    backgroundColor: 'white',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  zoomControls: {
    position: 'absolute',
    right: 16,
    bottom: 100,
  },
  zoomBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    marginBottom: 8,
  },
  zoomBtnDisabled: {
    opacity: 0.4,
  },
  zoomText: {
    fontSize: 22,
    color: '#1a1a2e',
    fontWeight: '600',
    lineHeight: 26,
  },
  debugPill: {
    position: 'absolute',
    top: 110,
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