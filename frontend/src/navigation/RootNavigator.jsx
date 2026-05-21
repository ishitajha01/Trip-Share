import React, { useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AuthNavigator from "./AuthNavigator";
import MainAppNavigator from "./MainAppNavigator";

export default function RootNavigator() {
  // TODO: Replace with real auth state from Redux/store
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  return (
    <SafeAreaView style={{ flex: 1 }}>
    <NavigationContainer>
      {/* Dev-only toggle so interns can preview both flows without real auth */}
      <View style={styles.devToggle}>
        <Pressable
          style={styles.devButton}
          onPress={() => setIsLoggedIn((prev) => !prev)}
        >
          <Text style={styles.devButtonText}>
    {isLoggedIn ? "Switch to Auth" : "Switch to Main App"}
  </Text>
        </Pressable>
      </View>

      {isLoggedIn ? <MainAppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  devToggle: {
  position: "absolute",
  top: 50,
  left: 20,
  right: 20,
  zIndex: 999,
},
  devButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "#007AFF",
    borderRadius: 8,
    alignItems: "center",
  },
  devButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  container: {
  flex: 1,
},
});
