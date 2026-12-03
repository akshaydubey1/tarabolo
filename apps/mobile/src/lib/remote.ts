// Thin client for the Tara Bolo API (apps/api). Used only when Settings.apiUrl is set.
import type { Settings } from './types';

let deviceId: string | null = null;
function userId() {
  if (!deviceId) deviceId = `dev-${Math.random().toString(36).slice(2, 10)}`;
  return deviceId;
}

let authToken: string | null = null;
/** Set by the app state when the user signs in through the server. */
export function setAuthToken(t: string | null) { authToken = t; }

export function remote(settings: Pick<Settings, 'apiUrl' | 'region'>) {
  const base = settings.apiUrl.replace(/\/$/, '');
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-user-id': userId(), 'x-region': settings.region };
  if (authToken) headers.authorization = `Bearer ${authToken}`;
  async function handle(res: Response) {
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(body.message ?? body.error ?? `Request failed (${res.status})`) as Error & { code?: string; status?: number };
      err.code = body.error;
      err.status = res.status;
      (err as Error & { body?: unknown }).body = body;
      throw err;
    }
    return body;
  }
  return {
    get: (path: string) => fetch(base + path, { headers }).then(handle),
    post: (path: string, body: unknown) => fetch(base + path, { method: 'POST', headers, body: JSON.stringify(body) }).then(handle),
    put: (path: string, body: unknown) => fetch(base + path, { method: 'PUT', headers, body: JSON.stringify(body) }).then(handle),
    del: (path: string) => fetch(base + path, { method: 'DELETE', headers }).then(handle),
  };
}
