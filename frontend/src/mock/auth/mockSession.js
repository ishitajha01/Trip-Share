// In-memory session store
// Simulates a logged-in user without persistence
// Replace with AsyncStorage or secure token storage later

let currentUser = null;

export const getCurrentUser = () => currentUser;

export const setCurrentUser = (user) => {
  currentUser = user;
};

export const clearCurrentUser = () => {
  currentUser = null;
};