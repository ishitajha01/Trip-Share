import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import SplashScreen from "../screens/auth/SplashScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";
import ResetPasswordScreen from "../screens/auth/ResetPasswordScreen";
import PasswordResetSuccessScreen from "../screens/auth/PasswordResetSuccessScreen";


const Stack = createNativeStackNavigator();

/**
 * TODO: Replace with real auth state and conditional initial route
 
 * Auth flow stack:
 *
 *   Splash → Login → Register
 *                 ↘ ForgotPassword → ResetPassword → PasswordResetSuccess
 *                                                           ↓ (reset to Login)
 *
 * All screens use headerShown: false and the "fade" animation so each
 * screen's own Animated fade-in/out feels seamless.
 */
export default function AuthNavigator() {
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
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Register">
        {(props) => (
          <RegisterScreen
            {...props}
          />
        )}
      </Stack.Screen>

      <Stack.Screen
        name="ForgotPassword"
        component={ForgotPasswordScreen}
      />
      <Stack.Screen
        name="ResetPassword"
        component={ResetPasswordScreen}
      />
      <Stack.Screen
        name="PasswordResetSuccess"
        component={PasswordResetSuccessScreen}
      />
    </Stack.Navigator>
  );
}
