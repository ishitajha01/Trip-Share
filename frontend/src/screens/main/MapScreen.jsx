// frontend/src/screens/main/MapScreen.jsx

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Platform,
  StatusBar,
  Animated,
  ScrollView,
  Dimensions,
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
import {
  connectSocket,
  disconnectSocket,
  emitLocationUpdate,
} from '../../services/socketService';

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

const DEFAULT_COORDS = [39.116901, -104.308726];
const DEFAULT_ZOOM = 13;
const TEMP_TRIP_ID = 'dev-trip-001';
const SCREEN_HEIGHT = Dimensions.get('window').height;

const AVATAR_COLORS = ['#4A90E2', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444'];

// Fallback demo members — only used when Redux trips state is not yet connected
const DEMO_MEMBERS = [
  { id: '1', name: 'Person 1', isOnline: true, latitude: 17.462135, longitude: 78.298677 },
  { id: '2', name: 'Person 2', isOnline: true, latitude: 17.461418, longitude: 78.311380 },
];

// ─── MapScreen ───────────────────────────────────────────────────────────────

export default function MapScreen({ route, navigation }) {
  const dispatch = useDispatch();
  const cameraRef = useRef(null);
  const [cameraCenter, setCameraCenter] = useState(null);

  // Bottom sheet animation — starts at peek position
  const sheetAnim = useRef(new Animated.Value(0)).current;
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    Animated.spring(sheetAnim, {
      toValue: 0,
      useNativeDriver: true,
    }).start();
  }, []);

  const [mapReady, setMapReady] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(DEFAULT_ZOOM);

  const currentLocation = useSelector(selectCurrentLocation);
  const isTracking = useSelector(selectIsTracking);
  const memberLocations = useSelector(selectMemberLocations);

  // i2 trip data — falls back gracefully if trips slice not yet in store
  const currentTrip = useSelector((state) => state.trips?.currentTrip);
  const tripMembers = currentTrip?.members || currentTrip?.trip_members || null;

  // Use real trip members if available, otherwise fall back to demo data
  const displayMembers = tripMembers
    ? tripMembers.map((m, i) => ({
      id: String(m.id || i),
      name: m.username || m.displayName || 'Member',
      isOnline: m.is_online ?? false,
      latitude: memberLocations[m.id]?.latitude ?? null,
      longitude: memberLocations[m.id]?.longitude ?? null,
    }))
    : DEMO_MEMBERS;

  // Trip ID: prefer route param, then Redux, then dev fallback
  const tripId = route?.params?.tripId || currentTrip?.id || TEMP_TRIP_ID;
  const tripName = currentTrip?.name || 'TripShare';

  const SHEET_PEEK = 80;
  const SHEET_OPEN_HEIGHT = SCREEN_HEIGHT * 0.55;

  // Bottom sheet open/close
  const toggleSheet = () => {
    const toValue = sheetOpen ? 0 : 1;
    Animated.spring(sheetAnim, {
      toValue,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
    setSheetOpen(!sheetOpen);
  };

  // Boot: request permission + start tracking + connect socket
  useEffect(() => {
    initLocationService(dispatch);
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setPermissionStatus('denied'); return; }
      setPermissionStatus('granted');
      await startLocationTracking(tripId);
      connectSocket(tripId, null, dispatch);
    })();
    return () => {
      stopLocationTracking();
      disconnectSocket();
    };
  }, []);

  // Fly to current location the first time GPS resolves
  const hasFlewToUser = useRef(false);
  useEffect(() => {
    if (currentLocation && mapReady && !hasFlewToUser.current) {
      hasFlewToUser.current = true;
      cameraRef.current?.flyTo({
        center: [currentLocation.longitude, currentLocation.latitude],
        duration: 800,
      });
    }

    // Emit location to backend every time GPS updates
    if (currentLocation) {
      emitLocationUpdate(tripId, {
        memberId: 'me', // Stage 5: replace with real user ID from state.auth.user.id
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        accuracy: currentLocation.accuracy,
      });
    }
  }, [currentLocation, mapReady]);

  const handleRecenter = () => {
    if (!currentLocation || !mapReady) return;
    cameraRef.current?.flyTo({
      center: [currentLocation.longitude, currentLocation.latitude],
      zoomLevel: 15,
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

  const onlineMembersCount = displayMembers.filter(m => m.isOnline).length + 1; // +1 for self

  // Bottom sheet: peeks 80px when closed, fully open when toggled
  const sheetTranslateY = sheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [SHEET_OPEN_HEIGHT - SHEET_PEEK, 0],
  });

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" />

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        {navigation && (
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>‹</Text>
          </TouchableOpacity>
        )}
        <View style={styles.headerText}>
          <Text style={styles.tripName}>{tripName}</Text>
          <Text style={styles.membersOnline}>{onlineMembersCount} members online</Text>
        </View>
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
          ref={(r) => { cameraRef.current = r; }}
          centerCoordinate={cameraCenter || (currentLocation ? [currentLocation.longitude, currentLocation.latitude] : DEFAULT_COORDS)}
          zoomLevel={cameraCenter ? 15 : DEFAULT_ZOOM}
          animationDuration={600}
          maxBounds={[-180, -85, 180, 85]}
          minZoom={3}
          maxZoom={18}
          pitch={0}
          bearing={0}
        />

        {/* MapLibre has no PointAnnotation export in this version; use Marker instead */}
        {mapReady && currentLocation && (
          <MapLibreGL.Marker
            id="current-user"
            lngLat={[currentLocation.longitude, currentLocation.latitude]}
            anchor="center"
          >
            <View style={styles.youDotOuter}>
              <View style={styles.youDotInner} />
            </View>
          </MapLibreGL.Marker>
        )}

        {mapReady && displayMembers.map((member, index) => {
          // Only render marker if we have real coordinates
          if (!member.latitude || !member.longitude) return null;
          const color = AVATAR_COLORS[index % AVATAR_COLORS.length];
          return (
            <MapLibreGL.Marker
              key={member.id}
              id={`member-${member.id}`}
              lngLat={[member.longitude, member.latitude]}
              anchor="bottom"
            >
              <View style={styles.avatarWrapper}>
                <View style={[styles.markerAvatar, { backgroundColor: color }]}>
                  {/* TODO: swap initials for <Image> when profile_picture field available from i1/i4 */}
                  <Text style={styles.initial}>{member.name[0].toUpperCase()}</Text>
                </View>
                {member.isOnline && <View style={styles.markerOnlineDot} />}
              </View>
            </MapLibreGL.Marker>
          );
        })}

        {/* ── Stage 4 Integration Point ───────────────────────────────────
            Object.entries(memberLocations).map(([userId, data]) => (
              <MemberMarker key={userId} userId={userId} data={data} />
            ))
        ────────────────────────────────────────────────────────────────── */}
      </MapView>
      {/* ── Zoom + Recenter Controls ─────────────────────────────────────── */}
      <View style={styles.zoomControls}>
        <TouchableOpacity style={styles.zoomBtn} onPress={handleZoomIn}>
          <Text style={styles.zoomText}>+</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.zoomBtn} onPress={handleZoomOut}>
          <Text style={styles.zoomText}>−</Text>
        </TouchableOpacity>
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

      {/* ── Member Panel Bottom Sheet ─────────────────────────────────────── */}
      {sheetOpen && (
        <TouchableOpacity
          style={styles.sheetBackdrop}
          activeOpacity={1}
          onPress={toggleSheet}
        />
      )}

      <Animated.View style={[styles.sheet, { transform: [{ translateY: sheetTranslateY }] }]}>
        {/* Sheet handle — tap to expand/collapse */}
        <TouchableOpacity onPress={toggleSheet} activeOpacity={0.7}>
          <View style={styles.sheetHandleBar} />
        </TouchableOpacity>

        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Trip Members</Text>
          <Text style={styles.sheetSubtitle}>{onlineMembersCount} of {displayMembers.length + 1} online</Text>
        </View>

        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          {/* Self row */}
          <View style={styles.memberRow}>
            <View style={[styles.rosterAvatar, { backgroundColor: '#4A90E2' }]}>
              <Text style={styles.rosterInitial}>Y</Text>
            </View>
            <View style={styles.memberInfo}>
              <Text style={styles.memberRowName}>You</Text>
              <Text style={styles.memberRowStatus}>
                {currentLocation ? '📍 Sharing location' : '⏳ Getting location...'}
              </Text>
            </View>
            <View style={[styles.onlineIndicator, styles.onlineIndicatorGreen]} />
          </View>

          {/* Other members */}
          {displayMembers.map((member, index) => {
            const color = AVATAR_COLORS[index % AVATAR_COLORS.length];
            return (
              <View key={member.id} style={styles.memberRow}>
                <View style={[styles.rosterAvatar, { backgroundColor: color }]}>
                  {/* TODO: swap for <Image> when profile_picture available */}
                  <Text style={styles.rosterInitial}>{member.name[0].toUpperCase()}</Text>
                </View>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberRowName}>{member.name}</Text>
                  <Text style={styles.memberRowStatus}>
                    {member.isOnline
                      ? member.latitude ? '📍 Location shared' : '🟢 Online'
                      : '⚫ Offline'}
                  </Text>
                </View>
                <View style={[
                  styles.onlineIndicator,
                  member.isOnline ? styles.onlineIndicatorGreen : styles.onlineIndicatorGray
                ]} />
              </View>
            );
          })}
        </ScrollView>
      </Animated.View>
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
    flexDirection: 'row',
    alignItems: 'center',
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
  markerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    elevation: 5,
  },
  markerOnlineDot: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: 'white',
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
  youDotOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(66, 133, 244, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#4285F4',
  },
  youDotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4285F4',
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
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  backBtnText: {
    fontSize: 24,
    color: '#1a1a2e',
    lineHeight: 28,
  },
  headerText: {
    flex: 1,
  },
  membersPanelBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  membersPanelBtnText: {
    fontSize: 18,
  },
  sheetBackdrop: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    zIndex: 20,
  },
  sheet: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
    height: SCREEN_HEIGHT * 0.55,
    zIndex: 30,
    elevation: 10,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e0e0e0',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  sheetHandleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e0e0e0',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  sheetHeader: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  sheetSubtitle: {
    fontSize: 12,
    color: '#4CAF50',
    marginTop: 2,
  },
  sheetScroll: {
    paddingHorizontal: 20,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  rosterAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rosterInitial: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  memberInfo: {
    flex: 1,
  },
  memberRowName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  memberRowStatus: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  onlineIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  onlineIndicatorGreen: {
    backgroundColor: '#4CAF50',
  },
  onlineIndicatorGray: {
    backgroundColor: '#ccc',
  },
});