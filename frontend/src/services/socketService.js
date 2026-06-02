import { io } from 'socket.io-client';

const SOCKET_URL = 'http://10.0.2.2:8000'; // Android emulator → localhost

let socket = null;

export const connectSocket = (tripId, token) => {
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    transports: ['websocket'],
    auth: { token },
    query: { tripId },
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
    timeout: 5000,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.warn('[Socket] Disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    // Expected during Stage 1 — backend not ready yet
    console.warn('[Socket] Connection error (backend not ready):', err.message);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('[Socket] Manually disconnected');
  }
};

export const emitLocationUpdate = (tripId, coords) => {
  if (!socket?.connected) {
    console.warn('[Socket] Not connected — location update skipped');
    return;
  }
  socket.emit('location_update', { tripId, ...coords });
};

export const getSocket = () => socket;