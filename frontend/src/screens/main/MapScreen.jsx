import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MapView, { PROVIDER_DEFAULT } from 'react-native-maps';

/**
 * MapScreen — main map screen for TripShare.
 * Stage 1: Static map placeholder.
 * Stage 2: Will add member markers, live location, socket connection.
 */
export default function MapScreen() {
  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={{
          latitude: 20.5937,
          longitude: 78.9629,
          latitudeDelta: 5,
          longitudeDelta: 5,
        }}
      />
      {/* Member list panel — Stage 2 */}
      <View style={styles.panel}>
        <Text style={styles.panelText}>Members Panel — Coming Soon</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  panel: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: 'white',
    padding: 16,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    elevation: 5,
  },
  panelText: { textAlign: 'center', color: '#555' },
});