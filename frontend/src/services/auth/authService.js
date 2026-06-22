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


export const SERVER_URL = "http://192.168.0.185:8000"; // replace with your server's IP address and port
const API_BASE_URL = `${SERVER_URL}/api`;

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

export const guestLogin = async () => {
    const response = await fetch(
        `${API_BASE_URL}/auth/guest/`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error("Guest login failed");
    }

    const normalizedData = {
        ...data,
        user: {
            ...data.user,
            isGuest: data.user?.is_guest,
        },
    };

    return normalizedData;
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

export const changePassword = async (
    currentPassword,
    newPassword,
    confirmPassword
) => {
    const accessToken = await getAccessToken();

    const response = await fetch(
        `${API_BASE_URL}/profile/change-password/`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword,
                confirm_password: confirmPassword,
            }),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message ||
            JSON.stringify(data)
        );
    }

    return data;
};

export const updateUsername = async (username) => {
    const accessToken = await getAccessToken();

    const response = await fetch(
        `${API_BASE_URL}/profile/me/`,
        {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                username,
            }),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.username?.[0] ||
            data.message ||
            "Failed to update profile"
        );
    }

    return data;
};

export const uploadAvatar = async (imageUri) => {
    const accessToken = await getAccessToken();

    const formData = new FormData();

    formData.append("avatar", {
        uri: imageUri,
        name: "avatar.jpg",
        type: "image/jpeg",
    });

    const response = await fetch(
        `${API_BASE_URL}/profile/avatar/`,
        {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
            body: formData,
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Avatar upload failed"
        );
    }

    return data;
};