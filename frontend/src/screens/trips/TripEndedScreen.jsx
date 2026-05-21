import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function TripEndedScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Trip Ended Screen (Placeholder)</Text>
      {/* TODO: Trip ended confirmation UI */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  text: { fontSize: 18 },
});
