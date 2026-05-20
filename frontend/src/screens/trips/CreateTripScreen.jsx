import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function CreateTripScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Create Trip Screen (Placeholder)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  text: { fontSize: 18 },
});
