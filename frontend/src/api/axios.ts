import axios from 'axios';
import { readAuth, removeAuth } from './sessionStorage';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || '/api';

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = readAuth()?.token;
    if (token && !config.headers.Authorization && !['/login', '/register'].includes(config.url ?? '')) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = readAuth()?.token;
    if (error.response?.status === 401 && token && error.config?.headers?.Authorization === `Bearer ${token}`) {
      removeAuth();
    }
    return Promise.reject(error);
  }
);

export function resolveStorageUrl(
  pathOrUrl?: string | null,
  fallback = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80'
): string {
  if (!pathOrUrl) return fallback;
  if (
    /^https?:\/\//i.test(pathOrUrl) ||
    pathOrUrl.startsWith('blob:') ||
    pathOrUrl.startsWith('data:')
  ) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/')
    ? pathOrUrl
    : pathOrUrl.startsWith('storage/')
    ? `/${pathOrUrl}`
    : `/storage/${pathOrUrl}`;
  return `${BACKEND_ORIGIN}${normalized}`;
}

export function extractApiError(
  error: unknown,
  fallback = 'Terjadi kesalahan pada server.'
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; error?: string; errors?: Record<string, string[]> }
      | undefined;

    if (data?.errors) {
      const firstFieldErrors = Object.values(data.errors)[0];
      if (Array.isArray(firstFieldErrors) && firstFieldErrors.length > 0) {
        return firstFieldErrors[0];
      }
    }
    if (!error.response) return 'Server tidak terhubung. Coba lagi.';
    if (error.response.status < 500 && data?.message) return data.message;
    return fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

export default api;
