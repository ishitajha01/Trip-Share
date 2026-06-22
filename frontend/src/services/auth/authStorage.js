import AsyncStorage from "@react-native-async-storage/async-storage";

const AUTH_USER_KEY = "@tripshare_user";
const ACCESS_TOKEN_KEY = "@tripshare_access_token";
const REFRESH_TOKEN_KEY = "@tripshare_refresh_token";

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

export const saveTokens = async (access, refresh) => {
  try {
    await AsyncStorage.multiSet([
      [ACCESS_TOKEN_KEY, access],
      [REFRESH_TOKEN_KEY, refresh],
    ]);
  } catch (error) {
    console.error("Failed to save tokens:", error);
  }
};

export const getAccessToken = async () => {
  return AsyncStorage.getItem(ACCESS_TOKEN_KEY);
};

export const getRefreshToken = async () => {
  return AsyncStorage.getItem(REFRESH_TOKEN_KEY);
};

export const clearTokens = async () => {
  await AsyncStorage.multiRemove([
    ACCESS_TOKEN_KEY,
    REFRESH_TOKEN_KEY,
  ]);
};