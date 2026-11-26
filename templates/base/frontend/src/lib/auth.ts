import { request } from './api';

export type Role = 'USER' | 'ADMIN';

export type UserProfile = {
  id: string;
  email: string;
  role: Role;
  createdAt: string;
};

export type Session = UserProfile & {
  token: string;
};

export type AdminStats = {
  totalUsers: number;
  adminCount: number;
  userCount: number;
  status: string;
};

export type UserPage = {
  content: UserProfile[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

function jsonHeaders(token?: string): Record<string, string> {
  return token
    ? { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
    : { 'Content-Type': 'application/json' };
}

function authHeaders(token: string): Record<string, string> {
  return { Authorization: 'Bearer ' + token };
}

function credentials(form: HTMLFormElement): RequestInit {
  return {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(Object.fromEntries(new FormData(form))),
  };
}

const SESSION_KEY = 'springnext.session';

export function loadSession(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session>;
    if (!parsed.token || !parsed.id || !parsed.email || !parsed.role) return null;
    return parsed as Session;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_KEY);
}

export async function register(form: HTMLFormElement): Promise<{ email: string; role: Role }> {
  return request<{ email: string; role: Role }>('/auth/register', credentials(form));
}

export async function login(form: HTMLFormElement): Promise<Session> {
  const { token } = await request<{ token: string }>('/auth/login', credentials(form));
  const profile = await request<UserProfile>('/auth/me', {
    headers: authHeaders(token),
  });
  const session: Session = { token, ...profile };
  saveSession(session);
  return session;
}

export async function changePassword(
  token: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await request('/auth/change-password', {
    method: 'POST',
    headers: jsonHeaders(token),
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function getAdminStats(token: string): Promise<AdminStats> {
  return request<AdminStats>('/admin/stats', {
    headers: authHeaders(token),
  });
}

export async function listUsers(token: string, page = 0): Promise<UserPage> {
  return request<UserPage>('/admin/users?page=' + page + '&size=20', {
    headers: authHeaders(token),
  });
}

export async function updateUserRole(token: string, userId: string, role: Role): Promise<UserProfile> {
  return request<UserProfile>('/admin/users/' + userId + '/role', {
    method: 'PATCH',
    headers: jsonHeaders(token),
    body: JSON.stringify({ role }),
  });
}

export async function deleteUser(token: string, userId: string): Promise<void> {
  await request('/admin/users/' + userId, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}
