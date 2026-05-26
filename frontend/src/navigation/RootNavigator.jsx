import React, { useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AuthNavigator from "./AuthNavigator";
import MainAppNavigator from "./MainAppNavigator";


export default function RootNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  return (
    <NavigationContainer>
      {isLoggedIn ? (
        <MainAppNavigator
          setIsLoggedIn={setIsLoggedIn}
        />
      ) : (
        <AuthNavigator
          setIsLoggedIn={setIsLoggedIn}
        />
      )}
    </NavigationContainer>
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
