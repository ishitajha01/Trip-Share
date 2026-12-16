export const API_URL = (process.env.EXPO_PUBLIC_BASE_URL || 'http://10.0.2.2:8000').replace(/\/$/, '');

// JWTs are sent after opening the connection, never in the URL.
export function createTripSocket(tripId, token, onEvent) {
  const url = `${API_URL.replace(/^http/, 'ws')}/ws/trip/${encodeURIComponent(tripId)}/`;
  let socket;
  let timer;
  let closed = false;
  let ready = false;
  let attempts = 0;

  const send = (message) => {
    if (ready && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };
  const connect = () => {
    if (closed) return;
    socket = new WebSocket(url);
    socket.onopen = () => socket.send(JSON.stringify({ type: 'authenticate', token }));
    socket.onmessage = ({ data }) => {
      try {
        const event = JSON.parse(data);
        if (event.type === 'ready') {
          ready = true;
          attempts = 0;
        }
        onEvent(event);
      } catch {
        onEvent({ type: 'error' });
      }
    };
    socket.onclose = ({ code }) => {
      ready = false;
      if (closed) return;
      onEvent({ type: code === 4401 || code === 4403 ? 'unauthorized' : 'disconnected' });
      if (code !== 4401 && code !== 4403) {
        timer = setTimeout(connect, Math.min(15000, 1000 * 2 ** attempts++));
      }
    };
  };
  connect();
  return {
    send,
    close() {
      closed = true;
      clearTimeout(timer);
      socket?.close();
    },
  };
}
