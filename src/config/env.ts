const defaultApiBase = import.meta.env.PROD ? '/api/v1' : 'http://localhost:8000/api/v1';
const defaultMediaBase = import.meta.env.PROD ? '' : 'http://localhost:8000';

export const ENV = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL ?? defaultApiBase,
  MEDIA_BASE_URL: import.meta.env.VITE_MEDIA_BASE_URL ?? defaultMediaBase,
  APP_NAME: import.meta.env.VITE_APP_NAME || 'Aurelia Commerce',
};

export function resolveMediaUrl(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${ENV.MEDIA_BASE_URL}${clean}`;
}
