import { io } from 'socket.io-client';

// src/services/socketService.js

// 🛠️ Pulled directly from your local environment configuration
const BASE_URL = process.env.EXPO_PUBLIC_BASE_URL;

// Dynamic URL configuration targeting your laptop's local server layout
const SOCKET_URL = BASE_URL;

// HTTP REST API endpoint matching your server configuration
export const API_URL = BASE_URL;

let socket = null;

export const connectSocket = (tripId, token) => {
  // 🚨 CRITICAL DEFENSIVE GUARDRAIL
  // Prevents eager tab mounting from spamming the network with uninitialized data
  if (!tripId || tripId === 'undefined') {
    console.warn('[Socket] Aborting connection: tripId is uninitialized or undefined.');
    return null;
  }

  // If a valid socket connection already exists for this instance, reuse it
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    transports: ['websocket'],
    auth: { token },
    query: { tripId }, // Now guaranteed to be a valid identifier string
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
  if (reconnectTimer) clearTimeout(reconnectTimer);
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('[Socket] Manually disconnected');
  }
};

// ─── Emit location update ────────────────────────────────────────────────────

export const emitLocationUpdate = (tripId, coords) => {
  if (!socket?.connected) {
    console.warn('[Socket] Not connected — location update skipped');
    return;
  }
  socket.emit('location_update', { tripId, ...coords });
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

export const isConnected = () => socket && socket.connected;
export const getSocket = () => socket;