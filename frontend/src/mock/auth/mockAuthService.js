// Mock authentication service
// Simulates backend auth logic entirely in-memory
// Replace each function with real API calls later

import { mockUsers } from "./mockUsers";
import { setCurrentUser, clearCurrentUser } from "./mockSession";

/**
 * Authenticates a user by email and password.
 * Email match is case-insensitive; password match is exact.
 */
export const login = (email, password) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = mockUsers.find(
    (u) =>
      u.email.toLowerCase() === normalizedEmail && u.password === password
  );

  if (!user) {
    throw new Error("Invalid email or password");
  }

  setCurrentUser(user);
  return user;
};

/**
 * Registers a new user.
 * Validates uniqueness of email and username (case-insensitive).
 */
export const register = ({ username, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim().toLowerCase();

  const emailExists = mockUsers.some(
    (u) => u.email.toLowerCase() === normalizedEmail
  );
  if (emailExists) {
    throw new Error("Email already exists");
  }

  const usernameExists = mockUsers.some(
    (u) => u.username.toLowerCase() === normalizedUsername
  );
  if (usernameExists) {
    throw new Error("Username already exists");
  }

  const newUser = {
    id: Date.now().toString(),
    username: username.trim(),
    email: email.trim(),
    password,
    tripsCreated: 0,
    tripsJoined: 0,
  };

  mockUsers.push(newUser);
  setCurrentUser(newUser);
  return newUser;
};

/**
 * Logs out the current user by clearing the session.
 */
export const logout = () => {
  clearCurrentUser();
  return { success: true };
};

export const changePassword = (userId, newPassword) => {
  const user = mockUsers.find((u) => u.id === userId);

  if (!user) {
    throw new Error("User not found");
  }

  return {
    ...user,
    password: newPassword,
  };
};