import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDispatch } from 'react-redux';
import { joinTrip } from '../../store/tripSlice';

export default function JoinTripScreen({ route, navigation }) {
  const dispatch = useDispatch();
  const [code, setCode] = useState(route.params?.inviteCode || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const join = async () => {
    if (!code.trim()) { setError('Enter an invite code.'); return; }
    setLoading(true);
    setError('');
    try {
      const result = await dispatch(joinTrip(code.trim().toUpperCase())).unwrap();
      navigation.replace('TripDetail', { tripId: result.trip.id });
    } catch {
      setError('Could not join this trip. Check the invite code and try again.');
    } finally { setLoading(false); }
  };
  return <View style={styles.page}>
    <Text style={styles.title}>Join a trip</Text>
    <Text>Enter the invite code shared by the trip organiser.</Text>
    <TextInput style={styles.input} value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="Invite code" />
    {error ? <Text style={styles.error}>{error}</Text> : null}
    <Pressable style={styles.button} disabled={loading} onPress={join}><Text style={styles.buttonText}>{loading ? 'Joining…' : 'Join trip'}</Text></Pressable>
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, gap: 14, backgroundColor: 'white' },
  title: { fontSize: 24, fontWeight: '700' }, input: { borderWidth: 1, borderColor: '#cbd5e1', padding: 12, borderRadius: 8 },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '700' }, error: { color: '#b91c1c' },
});
