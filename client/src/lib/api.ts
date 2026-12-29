import { handleMobileRequest } from './mobileStore';

const TOKEN_KEY = 'termwise_auth_token';

function isStandaloneMobile(): boolean {
  if (import.meta.env.VITE_STANDALONE_MOBILE === 'true') return true;
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') return true;
  return false;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  errors?: Array<{ field: string; message: string }>;
  constructor(message: string, status: number, errors?: Array<{ field: string; message: string }>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<{ success: boolean; message: string; data: T; meta?: any }> {
  const token = getStoredToken();
  if (isStandaloneMobile()) {
    try {
      return await handleMobileRequest<T>(path, options, token);
    } catch (err: any) {
      throw new ApiError(err.message || 'Action failed', err.status || 400);
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const base = import.meta.env.VITE_API_URL || '/api';
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const json = await res.json().catch(() => ({ success: false, message: 'Unexpected server response.' }));
  if (!res.ok || json.success === false) {
    throw new ApiError(json.message || `Request failed (${res.status})`, res.status, json.errors);
  }
  return json;
}
