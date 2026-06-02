import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Marker } from 'react-native-maps';

/**
 * MemberMarker — renders a user avatar as a map pin.
 * Props:
 *   member: { id, name, latitude, longitude, isOnline }
 */
const MemberMarker = ({ member }) => {
  if (!member?.latitude || !member?.longitude) return null;

  return (
    <Marker
      coordinate={{ latitude: member.latitude, longitude: member.longitude }}
      title={member.name}
    >
      <View style={[styles.avatar, member.isOnline ? styles.online : styles.offline]}>
        <Text style={styles.initial}>
          {member.name?.[0]?.toUpperCase() ?? '?'}
        </Text>
      </View>
    </Marker>
  );
};

const styles = StyleSheet.create({
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  online: { backgroundColor: '#4CAF50' },
  offline: { backgroundColor: '#9E9E9E' },
  initial: { color: 'white', fontWeight: 'bold', fontSize: 14 },
});

export default MemberMarker;