/**
 * Session management utilities using Cloudflare KV
 * Sessions are stored with a 30-day TTL
 */

import type { Env, Session, User } from '@dig/shared';

const SESSION_TTL = 60 * 60 * 24 * 30; // 30 days in seconds
const SESSION_COOKIE_NAME = 'dig_session';

/**
 * Generate a cryptographically secure random session token
 */
export function generateSessionToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Create a new session for a user
 */
export async function createSession(env: Env, userId: number, discordId: string): Promise<string> {
  const token = generateSessionToken();
  const now = Date.now();

  const session: Session = {
    user_id: userId,
    discord_id: discordId,
    created_at: now,
    expires_at: now + (SESSION_TTL * 1000),
  };

  await env.SESSIONS.put(token, JSON.stringify(session), {
    expirationTtl: SESSION_TTL,
  });

  return token;
}

/**
 * Get session from KV by token
 */
export async function getSession(env: Env, token: string): Promise<Session | null> {
  const sessionData = await env.SESSIONS.get(token);
  if (!sessionData) {
    return null;
  }

  const session = JSON.parse(sessionData) as Session;

  // Check if session is expired
  if (Date.now() > session.expires_at) {
    await env.SESSIONS.delete(token);
    return null;
  }

  return session;
}

/**
 * Delete a session
 */
export async function deleteSession(env: Env, token: string): Promise<void> {
  await env.SESSIONS.delete(token);
}

/**
 * Get session token from request cookie
 */
export function getSessionToken(request: Request): string | null {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) {
    return null;
  }

  const cookies = cookieHeader.split(';').map(c => c.trim());
  const sessionCookie = cookies.find(c => c.startsWith(`${SESSION_COOKIE_NAME}=`));

  if (!sessionCookie) {
    return null;
  }

  return sessionCookie.split('=')[1];
}

/**
 * Get user from session
 */
export async function getUserFromSession(env: Env, request: Request): Promise<User | null> {
  const token = getSessionToken(request);
  if (!token) {
    return null;
  }

  const session = await getSession(env, token);
  if (!session) {
    return null;
  }

  // Fetch user from database
  const result = await env.DB.prepare(
    'SELECT * FROM users WHERE id = ?'
  ).bind(session.user_id).first<User>();

  return result || null;
}

/**
 * Create session cookie header
 */
export function createSessionCookie(token: string, env: Env): string {
  const isProduction = env.FRONTEND_URL.includes('https://');
  const maxAge = SESSION_TTL;

  return [
    `${SESSION_COOKIE_NAME}=${token}`,
    `Max-Age=${maxAge}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    isProduction ? 'Secure' : '',
  ].filter(Boolean).join('; ');
}

/**
 * Create cookie to delete session
 */
export function deleteSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax`;
}
