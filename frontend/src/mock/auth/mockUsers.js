// In-memory mock user database
// Replace this with real API/database calls later

export const GUEST_USER = {
  id: "guest",
  username: "Guest User",
  email: "",
  tripsCreated: 0,
  tripsJoined: 0,
  isGuest: true,
  avatar: null,
};

export const mockUsers = [
  {
    id: "1",
    username: "johndoe",
    email: "john@example.com",
    password: "123456",
    tripsCreated: 12,
    tripsJoined: 28,
    isGuest: false,
    avatar: null,
  },
];