import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function HomeScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Home Screen (Placeholder)</Text>
      {/* TODO: Dashboard UI — Create Trip opens trips stack */}
      <Pressable
        style={styles.link}
        onPress={() =>
          navigation.navigate("Trips", { screen: "CreateTrip" })
        }
      >
        <Text style={styles.linkText}>Go to Create Trip</Text>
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
