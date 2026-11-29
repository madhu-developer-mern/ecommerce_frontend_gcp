import axios from 'axios';
import { ENV } from '@/config/env';

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export function getOrCreateGuestToken(): string {
  let token = localStorage.getItem('ecom_guest_token');
  if (!token) {
    token = crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem('ecom_guest_token', token);
  }
  return token;
}

export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const csrfToken = getCookie('ecom_csrftoken');
  if (csrfToken && config.method && !['get', 'head', 'options'].includes(config.method.toLowerCase())) {
    config.headers['X-CSRFToken'] = csrfToken;
  }
  const url = config.url || '';
  if (url.startsWith('/cart') || url.startsWith('/auth/login') || url.startsWith('/auth/register')) {
    config.headers['X-Guest-Token'] = getOrCreateGuestToken();
  }
  return config;
});

export async function ensureCsrfToken(): Promise<void> {
  if (!getCookie('ecom_csrftoken')) {
    await apiClient.get('/auth/csrf');
  }
}

export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: { message?: string; details?: unknown } } | undefined;
    if (data?.error?.message) return data.error.message;
    if (err.message) return err.message;
  }
  return 'An unexpected error occurred.';
}
