// src/api/client.js
// Lightweight fetch-based API client for the Trip-Share mobile app.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../services/socketService';
import { refreshSession } from '../services/auth/tokenRefresh';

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
  const headers = { ...DEFAULT_HEADERS };

  try {
    // 🛠️ FIX: Look directly at the token slot instead of checking inside the user profile object
    const token = await AsyncStorage.getItem('@tripshare_access_token');

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch (error) {
    console.error('[API Client] Mobile local storage read exception:', error);
  }

  const options = {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  };
  let response = await fetch(buildUrl(path), options);
  if (response.status === 401 && headers.Authorization) {
    const token = await refreshSession();
    headers.Authorization = `Bearer ${token}`;
    response = await fetch(buildUrl(path), options);
  }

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
