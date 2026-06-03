// frontend/src/screens/main/MapScreen.jsx

import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  Platform,
  StatusBar,
  Dimensions,
} from 'react-native';
import * as Location from 'expo-location';
import { useSelector, useDispatch } from 'react-redux';
import {
  selectCurrentLocation,
  selectIsTracking,
} from '../../store/locationSlice';
import {
  initLocationService,
  startLocationTracking,
  stopLocationTracking,
} from '../../services/locationService';

const { width, height } = Dimensions.get('window');
const TEMP_TRIP_ID = 'dev-trip-001';

const DEMO_MEMBERS = [
  { id: '1', name: 'Person 1', isOnline: true,  latitude: 17.462135, longitude: 78.298677 },
  { id: '2', name: 'Person 2', isOnline: true,  latitude: 17.461418, longitude: 78.311380 },
];

// Convert real GPS coords to screen position relative to a center point
function gpsToScreen(lat, lng, centerLat, centerLng) {
  const scale = 8000; // tweak this to spread markers more/less
  const x = width / 2 + (lng - centerLng) * scale;
  const y = height / 2 - (lat - centerLat) * scale;
  return { x, y };
}

function MemberPin({ member, centerLat, centerLng }) {
  const { x, y } = gpsToScreen(member.latitude, member.longitude, centerLat, centerLng);
  return (
    <View style={[styles.avatarWrapper, { top: y, left: x }]}>
      <View style={[styles.avatar, member.isOnline ? styles.online : styles.offline]}>
        <Text style={styles.initial}>{member.name[0].toUpperCase()}</Text>
      </View>
      {member.isOnline && <View style={styles.onlineDot} />}
      <Text style={styles.memberName}>{member.name}</Text>
    </View>
  );
}

export default function MapScreen() {
  const dispatch = useDispatch();
  const [permissionStatus, setPermissionStatus] = useState(null);

  const currentLocation = useSelector(selectCurrentLocation);
  const isTracking = useSelector(selectIsTracking);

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

  const centerLat = currentLocation?.latitude ?? 17.462;
  const centerLng = currentLocation?.longitude ?? 78.305;

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.tripName}>TripShare</Text>
        <Text style={styles.membersOnline}>3 Members Online</Text>
      </View>

      {/* Your marker — always center */}
      <View style={styles.youWrapper}>
        <View style={styles.youOuter}>
          <View style={styles.youInner} />
        </View>
        <Text style={styles.youLabel}>You</Text>
      </View>

      {/* Friend markers */}
      {currentLocation && DEMO_MEMBERS.map(member => (
        <MemberPin
          key={member.id}
          member={member}
          centerLat={centerLat}
          centerLng={centerLng}
        />
      ))}

      {/* Debug pill */}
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
    backgroundColor: '#d8e8d8',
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
    position: 'absolute',
    top: height / 2 - 15,
    left: width / 2 - 15,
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
  },
  avatarWrapper: {
    position: 'absolute',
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