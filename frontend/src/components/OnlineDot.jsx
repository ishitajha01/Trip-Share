import React from 'react';
import { View, StyleSheet } from 'react-native';

/**
 * OnlineDot — small green/red indicator dot.
 * Props:
 *   isOnline: boolean
 *   size: number (default 10)
 */
const OnlineDot = ({ isOnline = false, size = 10 }) => {
  return (
    <View
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2 },
        isOnline ? styles.online : styles.offline,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  dot: { borderWidth: 1.5, borderColor: 'white' },
  online: { backgroundColor: '#4CAF50' },
  offline: { backgroundColor: '#F44336' },
});

export default OnlineDot;