import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import SplashScreen from "../screens/auth/SplashScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";

const Stack = createNativeStackNavigator();

/**
 * Auth flow stack: Splash → Login → Register
 * TODO: Replace with real auth state and conditional initial route
 */
export default function AuthNavigator({ setIsLoggedIn }) {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{ headerShown: false, animation: "fade", }}
    >
      <Stack.Screen
        name="Splash"
        component={SplashScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="Login">
  {(props) => (
    <LoginScreen
      {...props}
      setIsLoggedIn={setIsLoggedIn}
    />
  )}
</Stack.Screen>
      <Stack.Screen name="Register">
  {(props) => (
    <RegisterScreen
      {...props}
      setIsLoggedIn={setIsLoggedIn}
    />
  )}
</Stack.Screen>
    </Stack.Navigator>
  );
}
