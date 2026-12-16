import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { restoreSession } from "../store/authSlice";
import { getAuthUser, saveAuthUser } from "../services/auth/authStorage";
import { getProfile } from "../services/auth/authService";
import { NavigationContainer } from "@react-navigation/native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AuthNavigator from "./AuthNavigator";
import MainAppNavigator from "./MainAppNavigator";


export default function RootNavigator() {
  const isAuthenticated = useSelector(
    (state) => state.auth.isAuthenticated
  );

  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreUser = async () => {
      const user = await getAuthUser();

      if (user) {
        try {
          //console.log("FETCHING PROFILE");
          const profile = await getProfile();
          //console.log("PROFILE:", profile);

          await saveAuthUser(profile);

          dispatch(restoreSession(profile));
        } catch (error) {
          //dispatch(restoreSession(user));
          console.log("PROFILE ERROR:", error);
        }
      }

      setLoading(false);
    };

    restoreUser();
  }, []);

  if (loading) {
    return null;
  }


  return (
    <NavigationContainer linking={{ prefixes: ['tripshare://'], config: { screens: {
      ResetPassword: 'reset-password', Trips: { screens: { JoinTrip: 'join' } },
    } } }}>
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
