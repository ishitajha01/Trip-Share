// Auth service abstraction layer
// Screens import from here — never directly from the mock layer.
// Swap the import below to point at a real API service when ready.

// export { login, register, logout } from "../../mock/auth/mockAuthService";

import {
    getAccessToken,
    getRefreshToken,
    clearTokens,
    clearAuthUser,
    saveTokens,
} from "./authStorage";

const API_BASE_URL = "http://192.168.0.185:8000/api";

export const login = async (email, password) => {
    const response = await fetch(
        `${API_BASE_URL}/auth/login/`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                email,
                password,
            }),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Login failed"
        );
    }

    return data;
};

export const getProfile = async () => {
    //console.log("GET PROFILE CALLED");

    const accessToken = await getAccessToken();

    const response = await fetch(
        `${API_BASE_URL}/profile/me/`,
        {
            method: "GET",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
            },
        }
    );

    const data = await response.json();

    //console.log("PROFILE RESPONSE:", data);

    if (!response.ok) {
        throw new Error("Failed to fetch profile");
    }

    return data;
};

export const logoutUser = async () => {
    const accessToken = await getAccessToken();
    const refreshToken = await getRefreshToken();

    const response = await fetch(
        `${API_BASE_URL}/auth/logout/`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                refresh: refreshToken,
            }),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Logout failed"
        );
    }

    await clearTokens();
    await clearAuthUser();

    return data;
};

export const register = async (
    username,
    email,
    password,
    confirmPassword
) => {
    console.log({
        username,
        email,
        password,
        confirmPassword,
    });
    const response = await fetch(
        `${API_BASE_URL}/auth/register/`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                username,
                email,
                password,
                confirm_password: confirmPassword,
            }),
        }
    );

    const data = await response.json();

    console.log("REGISTER RESPONSE:", data);

    if (!response.ok) {
        throw new Error(
            data.message || "Registration failed"
        );
    }

    return data;
};

export const refreshToken = async () => {
    const refresh = await getRefreshToken();

    const response = await fetch(
        `${API_BASE_URL}/auth/token/refresh/`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                refresh,
            }),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error("Token refresh failed");
    }

    await saveTokens(
        data.access,
        refresh
    );

    return data;
};