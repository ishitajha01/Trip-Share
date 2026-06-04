import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function TripsScreen({ navigation }) {
  const tripRoutes = [
    { label: "Create Trip", screen: "CreateTrip" },
    { label: "Trip Detail", screen: "TripDetail" },
    { label: "Join Trip", screen: "JoinTrip" },
    { label: "Members Location", screen: "MembersLocation" },
    { label: "Trip Ended", screen: "TripEnded" },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Trips Screen (Placeholder)</Text>
      {/* TODO: Trip list UI — wireframe links to trip stack screens */}
      {tripRoutes.map(({ label, screen }) => (
        <Pressable
          key={screen}
          style={styles.link}
          onPress={() => navigation.navigate(screen)}
        >
          <Text style={styles.linkText}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  text: { fontSize: 18, marginBottom: 16 },
  link: { padding: 10 },
  linkText: { color: "#007AFF", fontSize: 16 },
});

