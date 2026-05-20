import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import TripsScreen from "../screens/main/TripsScreen";
import CreateTripScreen from "../screens/trips/CreateTripScreen";
import TripDetailScreen from "../screens/trips/TripDetailScreen";
import JoinTripScreen from "../screens/trips/JoinTripScreen";
import MembersLocationScreen from "../screens/trips/MembersLocationScreen";
import TripEndedScreen from "../screens/trips/TripEndedScreen";

const Stack = createNativeStackNavigator();

/**
 * Nested stack for the Trips tab.
 * Flow: Trips list → Create / Detail / Join / Members / Ended
 */
export default function TripsNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="TripsHome"
        component={TripsScreen}
        options={{ title: "Trips" }}
      />
      <Stack.Screen
        name="CreateTrip"
        component={CreateTripScreen}
        options={{ title: "Create Trip" }}
      />
      <Stack.Screen
        name="TripDetail"
        component={TripDetailScreen}
        options={{ title: "Trip Detail" }}
      />
      <Stack.Screen
        name="JoinTrip"
        component={JoinTripScreen}
        options={{ title: "Join Trip" }}
      />
      <Stack.Screen
        name="MembersLocation"
        component={MembersLocationScreen}
        options={{ title: "Members Location" }}
      />
      <Stack.Screen
        name="TripEnded"
        component={TripEndedScreen}
        options={{ title: "Trip Ended" }}
      />
    </Stack.Navigator>
  );
}
