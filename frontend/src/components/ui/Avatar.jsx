import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function Avatar({ label = "A" }) {
  return (
    <View style={styles.avatar}>
      <Text>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eee",
  },
});
