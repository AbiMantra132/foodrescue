const sessionKey = 'foodrescue_api_session';

export function readAuth(): { token: string; user: unknown; loginAt: string } | null {
  try {
    return JSON.parse(sessionStorage.getItem(sessionKey) ?? localStorage.getItem(sessionKey) ?? 'null');
  } catch {
    return null;
  }
}

export function writeAuth(token: string, user: unknown, loginAt: string, remember?: boolean) {
  const storage = remember ?? (localStorage.getItem(sessionKey) !== null);
  const target = storage ? localStorage : sessionStorage;
  const other = storage ? sessionStorage : localStorage;
  target.setItem(sessionKey, JSON.stringify({ token, user, loginAt }));
  other.removeItem(sessionKey);
}

export function removeAuth() {
  sessionStorage.removeItem(sessionKey);
  localStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event('foodrescue:session-ended'));
}
