import { API_URL } from '../socketService';
import { getRefreshToken, saveTokens } from './authStorage';

let pending;

export function refreshSession() {
  if (!pending) {
    pending = (async () => {
      const refresh = await getRefreshToken();
      if (!refresh) throw new Error('Sign in again to continue.');
      const response = await fetch(`${API_URL}/api/auth/token/refresh/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh }),
      });
      if (!response.ok) throw new Error('Your session expired. Sign in again.');
      const data = await response.json();
      await saveTokens(data.access, data.refresh || refresh);
      return data.access;
    })().finally(() => { pending = null; });
  }
  return pending;
}
