import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function SplashScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Splash Screen (Placeholder)</Text>
      {/* TODO: Auto-navigate after splash delay when auth is implemented */}
      <Pressable
        style={styles.link}
        onPress={() => navigation.navigate("Login")}
      >
        <Text style={styles.linkText}>Go to Login</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  text: { fontSize: 18, marginBottom: 16 },
  link: { padding: 12 },
  linkText: { color: "#007AFF", fontSize: 16 },
});
