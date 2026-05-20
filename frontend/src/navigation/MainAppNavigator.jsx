import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import HomeScreen from "../screens/main/HomeScreen";
import MapScreen from "../screens/main/MapScreen";
import ProfileScreen from "../screens/main/ProfileScreen";
import TripsNavigator from "./TripsNavigator";

const Tab = createBottomTabNavigator();

/**
 * Main app bottom tabs: Home, Trips, Map, Profile
 * Trips tab contains a nested stack (TripsNavigator) for trip-related screens
 */
export default function MainAppNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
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
        component={ProfileScreen}
        options={{ title: "Profile" }}
      />
    </Tab.Navigator>
  );
}
