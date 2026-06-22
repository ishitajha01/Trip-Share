// frontend/src/services/socketService.js
// Intern 3 — WebSocket service for real-time location sharing
// Connects to Django Channels backend at ws://host/ws/trip/<trip_id>/

let ws = null;
let currentTripId = null;
let dispatch = null;
let reconnectTimer = null;
let reconnectAttempts = 0;
const MAX_RECONNECT = 5;

const WS_BASE = 'ws://10.0.2.2:8000/ws/trip';

// ─── Connect ─────────────────────────────────────────────────────────────────

export const connectSocket = (tripId, token, reduxDispatch) => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    console.log('[Socket] Already connected');
    return;
  }

  currentTripId = tripId;
  dispatch = reduxDispatch;

  const url = `${WS_BASE}/${tripId}/`;
  console.log('[Socket] Connecting to', url);

  ws = new WebSocket(url);

  ws.onopen = () => {
    console.log('[Socket] Connected to trip', tripId);
    reconnectAttempts = 0;
  };

  ws.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data);
      console.log('[Socket] Received:', data);

      if (data.type === 'location_update' && dispatch) {
        // Stage 5: dispatch to Redux memberLocations
        dispatch({
          type: 'location/updateMemberLocation',
          payload: {
            memberId: data.memberId,
            latitude: data.latitude,
            longitude: data.longitude,
            accuracy: data.accuracy,
          },
        });
      }
    } catch (err) {
      console.warn('[Socket] Failed to parse message:', err);
    }
  };

  ws.onerror = (e) => {
    console.warn('[Socket] Error:', e.message);
  };

  ws.onclose = (e) => {
    console.warn('[Socket] Closed:', e.code, e.reason);
    ws = null;
    if (reconnectAttempts < MAX_RECONNECT) {
      reconnectAttempts++;
      console.log(`[Socket] Reconnecting... attempt ${reconnectAttempts}`);
      reconnectTimer = setTimeout(() => {
        connectSocket(currentTripId, token, dispatch);
      }, 2000 * reconnectAttempts);
    }
  };
};

// ─── Disconnect ───────────────────────────────────────────────────────────────

export const disconnectSocket = () => {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  if (ws) {
    ws.close();
    ws = null;
    console.log('[Socket] Manually disconnected');
  }
};

// ─── Emit location update ─────────────────────────────────────────────────────

export const emitLocationUpdate = (tripId, coords) => {
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    console.warn('[Socket] Not connected — location update skipped');
    return;
  }
  const payload = JSON.stringify({
    type: 'location_update',
    memberId: coords.memberId,
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy,
  });
  ws.send(payload);
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

export const isConnected = () => ws && ws.readyState === WebSocket.OPEN;
export const getSocket = () => ws;