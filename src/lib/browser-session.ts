const tokenKeys = ['authToken', 'lawyerToken', 'lawyerAuthToken', 'token'];
export const sessionKeys = [...tokenKeys, 'refreshToken', 'user', 'lawyerUser', 'userStats'];
export const sessionChange = 'legalai-session-change';

export function getAccessToken() {
  for (const key of tokenKeys) {
    const token = localStorage.getItem(key);
    if (token) return token;
  }
  return null;
}

export function clearSession() {
  sessionKeys.forEach(key => localStorage.removeItem(key));
}

export async function authenticatedFetch(url: string, options: RequestInit) {
  const response = await fetch(url, options);
  if (response.status === 401) {
    const header = new Headers(options.headers).get('Authorization');
    const error = await response.clone().json().catch(() => null);
    const current = getAccessToken();
    if (current && header === `Bearer ${current}` &&
        ['TOKEN_EXPIRED', 'INVALID_TOKEN', 'SESSION_REVOKED'].includes(error?.code)) {
      clearSession();
      window.dispatchEvent(new Event(sessionChange));
    }
  }
  return response;
}
