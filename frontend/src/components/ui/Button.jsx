import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";

export default function Button({ title = "Button", onPress }) {
  return (
    <Pressable style={styles.button} onPress={onPress}>
      <Text style={styles.text}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { padding: 12, backgroundColor: "#ddd", borderRadius: 6 },
  text: { textAlign: "center" },
});
