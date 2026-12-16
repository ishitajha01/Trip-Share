import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTrips } from '../../store/tripSlice';

export default function MapScreen({ navigation }) {
  const dispatch = useDispatch();
  const trips = useSelector((state) => state.trips.trips);
  useFocusEffect(useCallback(() => { dispatch(fetchTrips()); }, [dispatch]));
  return <View style={styles.page}>
    <Text style={styles.title}>Choose a trip map</Text>
    <FlatList data={trips.filter((trip) => trip.status === 'active')} keyExtractor={(trip) => String(trip.id)}
      ListEmptyComponent={<Text>Create or join a trip to open its map.</Text>}
      renderItem={({ item }) => <Pressable style={styles.row} onPress={() => navigation.navigate('Trips', { screen: 'MembersLocation', params: { tripId: item.id } })}>
        <Text style={styles.name}>{item.name}</Text>
      </Pressable>} />
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: 'white', gap: 16 },
  title: { fontSize: 22, fontWeight: '700' },
  row: { padding: 16, backgroundColor: '#eff6ff', borderRadius: 10, marginBottom: 8 },
  name: { color: '#1d4ed8', fontWeight: '600' },
});
