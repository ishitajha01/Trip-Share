import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function MembersLocationScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Members Location Screen (Placeholder)</Text>
      {/* TODO: Member location list UI */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  text: { fontSize: 18 },
});
