// frontend/src/components/MemberMarker.jsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

/**
 * MemberMarker — renders a user avatar as a map pin.
 * Props:
 *   member: { id, name, latitude, longitude, isOnline }
 * 
 * Note: Wrap this in <Marker> from your map library when map is ready.
 */
const MemberMarker = ({ member }) => {
  if (!member?.latitude || !member?.longitude) return null;

  return (
    <View style={styles.wrapper}>
      <View style={[styles.avatar, member.isOnline ? styles.online : styles.offline]}>
        <Text style={styles.initial}>
          {member.name?.[0]?.toUpperCase() ?? '?'}
        </Text>
      </View>
      {member.isOnline && <View style={styles.onlineDot} />}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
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
});

export default MemberMarker;