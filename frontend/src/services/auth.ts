import api, { extractApiError } from '../api/axios';
import { readAuth, removeAuth, writeAuth } from '../api/sessionStorage';

export type Role = 'penyedia' | 'pengelola' | 'admin';

export interface BackendUser {
  id: number | string;
  name: string;
  email: string;
  role: Role;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  phone_number?: string;
  description?: string | null;
  is_active?: boolean;
}

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: Role;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  phone_number?: string;
  description?: string | null;
  loginAt: string;
}

function toSession(user: BackendUser, loginAt: string): UserSession {
  return {
    id: String(user.id),
    email: user.email,
    name: user.name,
    role: user.role,
    address: user.address,
    latitude: user.latitude ?? null,
    longitude: user.longitude ?? null,
    phone_number: user.phone_number,
    description: user.description ?? null,
    loginAt,
  };
}

export async function loginWithApi(
  emailInput: string,
  passwordInput: string,
  remember: boolean
): Promise<{ success: boolean; session?: UserSession; error?: string }> {
  try {
    const response = await api.post<{
      access_token: string;
      user: BackendUser;
      message?: string;
    }>('/login', {
      email: emailInput.trim().toLowerCase(),
      password: passwordInput,
    });

    const { access_token, user } = response.data;
    if (!access_token || !user) {
      return { success: false, error: 'Respons login dari server tidak lengkap.' };
    }

    const loginAt = new Date().toISOString();
    writeAuth(access_token, user, loginAt, remember);
    const session = toSession(user, loginAt);
    return { success: true, session };
  } catch (error) {
    return {
      success: false,
      error: extractApiError(error, 'Email atau kata sandi salah.'),
    };
  }
}

export async function registerWithApi(payload: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role: 'penyedia' | 'pengelola';
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  phone_number: string;
  description?: string;
}): Promise<{ success: boolean; user?: BackendUser; error?: string }> {
  try {
    const response = await api.post<{
      access_token?: string;
      user: BackendUser;
      message?: string;
    }>('/register', {
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      password_confirmation: payload.password_confirmation,
      role: payload.role,
      address: payload.address.trim(),
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      phone_number: payload.phone_number.trim(),
      description: payload.description?.trim() || null,
    });

    return { success: true, user: response.data.user };
  } catch (error) {
    return {
      success: false,
      error: extractApiError(error, 'Registrasi gagal. Periksa kembali data Anda.'),
    };
  }
}

export async function fetchCurrentUser(): Promise<UserSession | null> {
  const auth = readAuth();
  if (!auth?.token) return null;

  try {
    const response = await api.get<BackendUser>('/user');
    if (readAuth()?.token !== auth.token) return null;
    writeAuth(auth.token, response.data, auth.loginAt);
    return toSession(response.data, auth.loginAt);
  } catch {
    return getSession();
  }
}

export async function saveProfile(
  profile: Partial<
    Pick<BackendUser, 'name' | 'email' | 'address' | 'latitude' | 'longitude' | 'phone_number' | 'description'>
  >
): Promise<string | null> {
  try {
    const auth = readAuth();
    const { data } = await api.patch<BackendUser>('/user', profile);
    if (auth?.token && readAuth()?.token === auth.token) writeAuth(auth.token, data, auth.loginAt);
    return null;
  } catch (error) {
    return extractApiError(error, 'Gagal menyimpan profil.');
  }
}

export async function changePassword(
  current: string,
  password: string,
  confirmation: string
): Promise<string | null> {
  try {
    await api.patch('/user/password', {
      current_password: current,
      password,
      password_confirmation: confirmation,
    });
    return null;
  } catch (error) {
    return extractApiError(error, 'Gagal memperbarui kata sandi.');
  }
}

export function getSession(): UserSession | null {
  if (typeof window === 'undefined') return null;
  const auth = readAuth();
  const user = auth?.user as BackendUser | undefined;
  if (!auth?.token || !user || !['penyedia', 'pengelola', 'admin'].includes(user.role)) return null;
  return toSession(user, auth.loginAt);
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;

  const token = readAuth()?.token;
  if (token) {
    api.post('/logout', undefined, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
  }
  removeAuth();
}

export function getPortalPathForRole(role: Role): string {
  switch (role) {
    case 'pengelola':
      return '/pengelola/ringkasan';
    case 'admin':
      return '/admin/verifikasi';
    case 'penyedia':
    default:
      return '/provider/ringkasan';
  }
}

export function getPostLoginPath(role: Role, from: unknown): string {
  const fallback = getPortalPathForRole(role);
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return fallback;

  const origin = 'https://foodrescue.invalid';
  const destination = new URL(from, origin);
  const portal = fallback.slice(0, fallback.lastIndexOf('/'));
  if (destination.origin !== origin) return fallback;
  if (destination.pathname !== portal && !destination.pathname.startsWith(portal + '/')) return fallback;

  return destination.pathname + destination.search + destination.hash;
}

