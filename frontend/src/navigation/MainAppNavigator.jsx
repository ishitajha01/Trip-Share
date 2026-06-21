import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import HomeScreen from "../screens/main/HomeScreen";
import MapScreen from "../screens/main/MapScreen";
import ProfileScreen from "../screens/main/ProfileScreen";
import TripsNavigator from "./TripsNavigator";
import EditProfileScreen from "../screens/main/EditProfileScreen";
import AccountSettingsScreen from "../screens/main/AccountSettingsScreen";
import ChangePasswordScreen from "../screens/main/ChangePasswordScreen";

const Tab = createBottomTabNavigator();

const ProfileStack = createNativeStackNavigator();

function ProfileNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen
        name="ProfileMain"
        component={ProfileScreen}
      />
      <ProfileStack.Screen
        name="EditProfile"
        component={EditProfileScreen}
      />
      <ProfileStack.Screen
        name="AccountSettings"
        component={AccountSettingsScreen}
      />

      <ProfileStack.Screen
        name="ChangePassword"
        component={ChangePasswordScreen}
      />
    </ProfileStack.Navigator>
  );
}

/**
 * Main app bottom tabs: Home, Trips, Map, Profile
 * Trips tab contains a nested stack (TripsNavigator) for trip-related screens
 */
export default function MainAppNavigator({
}) {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: "Home" }}
      />
      <Tab.Screen
        name="Trips"
        component={TripsNavigator}
        options={{ headerShown: false }}
      />
      <Tab.Screen name="Map" component={MapScreen} options={{ title: "Map" }} />
      <Tab.Screen
        name="Profile"
        component={ProfileNavigator}
      />
    </Tab.Navigator>
  );
}

