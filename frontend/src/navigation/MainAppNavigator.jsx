import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import HomeScreen from "../screens/main/HomeScreen";
import ProfileScreen from "../screens/main/ProfileScreen";
import MapScreen from "../screens/main/MapScreen";
import CreateTripScreen from "../screens/trips/CreateTripScreen";
import TripDetailScreen from "../screens/trips/TripDetailScreen";
import JoinTripScreen from "../screens/trips/JoinTripScreen";

const Tab = createBottomTabNavigator();

export default function MainAppNavigator() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="CreateTrip" component={CreateTripScreen} />
      <Tab.Screen name="TripDetail" component={TripDetailScreen} />
      <Tab.Screen name="JoinTrip" component={JoinTripScreen} />
    </Tab.Navigator>
  );
}
