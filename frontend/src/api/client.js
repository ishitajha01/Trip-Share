// src/api/client.js
// Lightweight fetch-based API client for the Trip-Share mobile app.
//
// NOTE:
//   Do not use 0.0.0.0 from the mobile app. The device/emulator needs the
//   host machine LAN IP, which is currently configured as 192.168.0.115.

import { API_URL } from '../services/socketService';

const DEFAULT_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
};

const parseResponseBody = async (response) => {
  const text = await response.text();

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const buildUrl = (path) => {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
};

const request = async (method, path, body) => {
  const response = await fetch(buildUrl(path), {
    method,
    headers: DEFAULT_HEADERS,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await parseResponseBody(response);

  if (!response.ok) {
    const error = new Error(
      typeof data === 'string'
        ? data
        : data?.detail || data?.message || `Request failed with status ${response.status}`
    );

    error.response = {
      status: response.status,
      data,
    };

    throw error;
  }

  return { data };
};

const client = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};

export default client;
