import React from "react";
import { useSelector } from "react-redux";
import { NavigationContainer } from "@react-navigation/native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AuthNavigator from "./AuthNavigator";
import MainAppNavigator from "./MainAppNavigator";


export default function RootNavigator() {
  const isAuthenticated = useSelector(
    (state) => state.auth.isAuthenticated
  );

  return (
    <NavigationContainer>
      {isAuthenticated ? (
        <MainAppNavigator
        />
      ) : (
        <AuthNavigator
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
