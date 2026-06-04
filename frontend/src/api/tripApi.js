// src/api/tripApi.js
// Intern 2 (I2) - Trip API Module
// All trip-related HTTP calls using the shared Axios client.

import client from './client';

/**
 * Fetch all trips for the authenticated user (active + past).
 * GET /api/trips/
 */
export const fetchTripsApi = async () => {
  const response = await client.get('/api/trips/');
  return response.data;
};

/**
 * Create a new trip.
 * POST /api/trips/
 * @param {Object} tripData - { name, description, start_date, end_date, is_private }
 */
export const createTripApi = async (tripData) => {
  const response = await client.post('/api/trips/', tripData);
  return response.data;
};

/**
 * Fetch full details for a single trip.
 * GET /api/trips/:id/
 * @param {string|number} id - Trip primary key
 */
export const fetchTripDetailsApi = async (id) => {
  const response = await client.get(`/api/trips/${id}/`);
  return response.data;
};

/**
 * Join a trip using an invite token (from QR / deep link).
 * POST /api/trips/join/
 * @param {string} inviteToken - The unique invite token string
 */
export const joinTripApi = async (inviteToken) => {
  const response = await client.post('/api/trips/join/', { invite_token: inviteToken });
  return response.data;
};