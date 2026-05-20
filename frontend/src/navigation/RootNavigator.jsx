import React, { useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { Button, StyleSheet, View } from "react-native";
import AuthNavigator from "./AuthNavigator";
import MainAppNavigator from "./MainAppNavigator";

export default function RootNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  return (
    <NavigationContainer>
      <View style={styles.container}>
        {/* TODO: Replace with real auth state from store later */}
        <Button
          title={isLoggedIn ? "Switch to Auth Flow" : "Switch to Main App"}
          onPress={() => setIsLoggedIn((prev) => !prev)}
        />
        <View style={styles.navigatorContainer}>
          {isLoggedIn ? <MainAppNavigator /> : <AuthNavigator />}
        </View>
      </View>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navigatorContainer: { flex: 1 },
});
