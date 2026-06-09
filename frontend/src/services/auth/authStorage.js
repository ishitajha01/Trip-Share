import AsyncStorage from "@react-native-async-storage/async-storage";

const AUTH_USER_KEY = "@tripshare_user";

export const saveAuthUser = async (user) => {
  try {
    await AsyncStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify(user)
    );
  } catch (error) {
    console.error("Failed to save user:", error);
  }
};

export const getAuthUser = async () => {
  try {
    const user = await AsyncStorage.getItem(AUTH_USER_KEY);

    return user ? JSON.parse(user) : null;
  } catch (error) {
    console.error("Failed to load user:", error);
    return null;
  }
};

export const clearAuthUser = async () => {
  try {
    await AsyncStorage.removeItem(AUTH_USER_KEY);
  } catch (error) {
    console.error("Failed to clear user:", error);
  }
};