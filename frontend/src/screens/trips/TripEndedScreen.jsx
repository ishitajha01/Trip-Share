import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';

export default function TripEndedScreen({ route, navigation }) {
  const selected = useSelector((state) => state.trips.currentTrip);
  const trip = selected?.id === route.params?.tripId ? selected : null;
  return <View style={styles.page}>
    <Text style={styles.title}>Trip ended</Text>
    <Text style={styles.text}>{trip?.name || 'Your trip'} has ended. Location sharing has stopped.</Text>
    {trip && <Text style={styles.text}>{trip.memberCount ?? trip.member_count ?? 0} members</Text>}
    <Pressable style={styles.button} onPress={() => navigation.reset({ index: 0, routes: [{ name: 'TripsHome' }] })}>
      <Text style={styles.buttonText}>Back to trips</Text>
    </Pressable>
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1, padding: 24, justifyContent: 'center', gap: 16, backgroundColor: 'white' },
  title: { fontSize: 28, fontWeight: '700' }, text: { fontSize: 16, color: '#475569' },
  button: { backgroundColor: '#2563eb', padding: 16, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '700' },
});
