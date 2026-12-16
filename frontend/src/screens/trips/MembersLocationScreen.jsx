import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { fetchTripDetails } from '../../store/tripSlice';
import { getAccessToken } from '../../services/auth/authStorage';
import { createTripSocket } from '../../services/socketService';
import { watchTripLocation } from '../../services/locationService';

const mapStyle = {
  version: 8,
  sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: '© OpenStreetMap contributors' } },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

export default function MembersLocationScreen({ route, navigation }) {
  const tripId = route.params?.tripId;
  const dispatch = useDispatch();
  const userId = useSelector((state) => state.auth.user?.id);
  const [trip, setTrip] = useState(null);
  const [locations, setLocations] = useState({});
  const [online, setOnline] = useState({});
  const [connection, setConnection] = useState('Connecting');
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const socket = useRef(null);
  const subscription = useRef(null);
  const lastLocation = useRef(null);
  const active = useRef(false);
  const camera = useRef(null);
  const centered = useRef(false);

  useFocusEffect(useCallback(() => {
    if (!tripId) return undefined;
    active.current = true;
    centered.current = false;
    setLocations({});
    setOnline({});
    setConnection('Connecting');
    setError('');
    dispatch(fetchTripDetails(tripId)).unwrap().then((data) => {
      if (active.current) setTrip(data);
      if (data.status === 'ended') {
        if (active.current) setConnection('Trip ended');
        return null;
      }
      return getAccessToken();
    }).then((token) => {
      if (!active.current) return;
      if (!token) return;
      socket.current = createTripSocket(tripId, token, (event) => {
        if (!active.current) return;
        if (event.type === 'ready') setConnection('Connected');
        if (event.type === 'disconnected') { setConnection('Reconnecting'); setLocations({}); setOnline({}); }
        if (event.type === 'unauthorized') setConnection('Access denied. Sign in again or join the trip.');
        if (event.type === 'sharing_disabled') {
          subscription.current?.remove();
          subscription.current = null;
          lastLocation.current = null;
          setSharing(false);
          setLocations((old) => { const next = { ...old }; delete next[userId]; return next; });
          setError('Location sharing is disabled in account settings.');
        }
        if (event.type === 'trip_ended') {
          subscription.current?.remove();
          subscription.current = null;
          lastLocation.current = null;
          setSharing(false);
          setLocations({});
          setConnection('Trip ended');
        }
        if (event.type === 'request_location' && lastLocation.current) {
          socket.current?.send({ type: 'location_update', ...lastLocation.current });
        }
        if (event.type === 'location_update') {
          setLocations((old) => ({ ...old, [event.userId]: event }));
          if (!centered.current) {
            centered.current = true;
            camera.current?.flyTo({ center: [event.longitude, event.latitude], zoom: 13, duration: 500 });
          }
        }
        if (event.type === 'presence') {
          setOnline((old) => ({ ...old, [event.userId]: event.online }));
          if (!event.online) setLocations((old) => { const next = { ...old }; delete next[event.userId]; return next; });
        }
        if (event.type === 'sharing_stopped') {
          setLocations((old) => { const next = { ...old }; delete next[event.userId]; return next; });
        }
      });
    }).catch(() => { if (active.current) { setError('Could not load this trip.'); setConnection('Unavailable'); } });
    return () => {
      active.current = false;
      subscription.current?.remove();
      subscription.current = null;
      lastLocation.current = null;
      socket.current?.close();
      socket.current = null;
      setSharing(false);
      setBusy(false);
    };
  }, [dispatch, tripId, userId]));

  const toggleSharing = async () => {
    if (sharing) {
      subscription.current?.remove();
      subscription.current = null;
      lastLocation.current = null;
      socket.current?.send({ type: 'sharing_stopped' });
      setLocations((old) => { const next = { ...old }; delete next[userId]; return next; });
      setSharing(false);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const watcher = await watchTripLocation((location) => {
        if (!active.current) return;
        lastLocation.current = location;
        setLocations((old) => ({ ...old, [userId]: location }));
        socket.current?.send({ type: 'location_update', ...location });
        if (!centered.current) {
          centered.current = true;
          camera.current?.flyTo({ center: [location.longitude, location.latitude], zoom: 13, duration: 500 });
        }
      });
      if (!active.current) { watcher.remove(); return; }
      subscription.current = watcher;
      setSharing(true);
    } catch (err) {
      if (active.current) setError(err.message || 'Could not access location.');
    } finally {
      if (active.current) setBusy(false);
    }
  };

  if (!tripId) return <View style={styles.page}><Text>Select a trip to view its map.</Text></View>;
  const members = trip?.trip_members || [];
  return (
    <View style={styles.page}>
      <Text style={styles.title}>{trip?.name || 'Trip location'}</Text>
      <Text>{connection}</Text>
      <View style={styles.map}>
        <Map style={StyleSheet.absoluteFill} mapStyle={mapStyle}>
          <Camera ref={camera} initialViewState={{ center: [0, 20], zoom: 2 }} />
          {Object.entries(locations).map(([id, location]) => (
            <Marker key={id} lngLat={[location.longitude, location.latitude]}>
              <View style={styles.pin}><Text style={styles.pinText}>{id === String(userId) ? 'You' : members.find((m) => String(m.user_id) === id)?.username || 'Member'}</Text></View>
            </Marker>
          ))}
        </Map>
      </View>
      <Pressable style={styles.button} disabled={busy || (!sharing && connection !== 'Connected')} onPress={toggleSharing}>
        {busy ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>{sharing ? 'Stop sharing location' : 'Share my location'}</Text>}
      </Pressable>
      <Text style={styles.note}>Sharing lasts while this screen is open.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {members.map((member) => <Text key={member.id} style={styles.member}>
        {member.username}{member.user_id === userId ? ' (you)' : ''} · {online[member.user_id] ? 'Online' : 'Offline'}{locations[member.user_id] ? ' · Location shared' : ''}
      </Text>)}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 16, backgroundColor: '#fff', gap: 8 },
  title: { fontSize: 22, fontWeight: '700', color: '#172554' },
  map: { height: '48%', overflow: 'hidden', borderRadius: 12 },
  pin: { backgroundColor: '#2563eb', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 },
  pinText: { color: 'white', fontWeight: '600' },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '700' },
  note: { color: '#64748b' }, error: { color: '#b91c1c' },
  member: { paddingVertical: 6, color: '#334155' },
});
