/**
 * Discord OAuth2 authentication handlers
 */

import type { Env, DiscordUser, DiscordTokenResponse, User } from '@dig/shared';
import { createSession, createSessionCookie } from '../utils/session';
import { jsonError, redirect } from '../utils/response';

const DISCORD_API_BASE = 'https://discord.com/api/v10';

/**
 * Initiate Discord OAuth2 flow
 * Redirects user to Discord authorization page
 */
export async function handleLogin(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const returnTo = url.searchParams.get('return_to') || env.FRONTEND_URL;

  const discordAuthUrl = new URL('https://discord.com/api/oauth2/authorize');
  discordAuthUrl.searchParams.set('client_id', env.DISCORD_CLIENT_ID);
  discordAuthUrl.searchParams.set('redirect_uri', env.DISCORD_REDIRECT_URI);
  discordAuthUrl.searchParams.set('response_type', 'code');
  discordAuthUrl.searchParams.set('scope', 'identify email');
  discordAuthUrl.searchParams.set('state', returnTo); // Store return URL in state

  return redirect(discordAuthUrl.toString());
}

/**
 * Handle OAuth2 callback from Discord
 * Exchange code for access token, fetch user data, create/update user, create session
 */
export async function handleCallback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state') || env.FRONTEND_URL;

  if (!code) {
    return redirect(`${env.FRONTEND_URL}/login?error=no_code`);
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: env.DISCORD_CLIENT_ID,
        client_secret: env.DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: env.DISCORD_REDIRECT_URI,
      }),
    });

    if (!tokenResponse.ok) {
      console.error('Token exchange failed:', await tokenResponse.text());
      return redirect(`${env.FRONTEND_URL}/login?error=token_exchange_failed`);
    }

    const tokenData = await tokenResponse.json<DiscordTokenResponse>();

    // Fetch user data from Discord
    const userResponse = await fetch(`${DISCORD_API_BASE}/users/@me`, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    if (!userResponse.ok) {
      console.error('Failed to fetch user:', await userResponse.text());
      return redirect(`${env.FRONTEND_URL}/login?error=user_fetch_failed`);
    }

    const discordUser = await userResponse.json<DiscordUser>();

    // Check if user exists in database
    let user = await env.DB.prepare(
      'SELECT * FROM users WHERE discord_id = ?'
    ).bind(discordUser.id).first<User>();

    const isNewUser = !user;

    if (isNewUser) {
      // Create new user
      const insertResult = await env.DB.prepare(
        `INSERT INTO users (discord_id, discord_username, discord_avatar, email, role, membership_status)
         VALUES (?, ?, ?, ?, 'Member', 'Inactive')`
      ).bind(
        discordUser.id,
        discordUser.username,
        discordUser.avatar || '',
        discordUser.email || null
      ).run();

      // Fetch the newly created user
      user = await env.DB.prepare(
        'SELECT * FROM users WHERE discord_id = ?'
      ).bind(discordUser.id).first<User>();

      if (!user) {
        return redirect(`${env.FRONTEND_URL}/login?error=user_creation_failed`);
      }
    } else {
      // Update existing user's Discord data
      await env.DB.prepare(
        `UPDATE users SET discord_username = ?, discord_avatar = ?, email = ?
         WHERE discord_id = ?`
      ).bind(
        discordUser.username,
        discordUser.avatar || '',
        discordUser.email || user.email,
        discordUser.id
      ).run();

      // Refetch updated user
      user = await env.DB.prepare(
        'SELECT * FROM users WHERE discord_id = ?'
      ).bind(discordUser.id).first<User>();
    }

    if (!user) {
      return redirect(`${env.FRONTEND_URL}/login?error=user_not_found`);
    }

    // Create session
    const sessionToken = await createSession(env, user.id, user.discord_id);

    // Redirect to return URL with session cookie
    const response = redirect(isNewUser ? `${env.FRONTEND_URL}/profile/edit?welcome=true` : state);
    response.headers.append('Set-Cookie', createSessionCookie(sessionToken, env));

    return response;

  } catch (error) {
    console.error('OAuth callback error:', error);
    return redirect(`${env.FRONTEND_URL}/login?error=internal_error`);
  }
}

/**
 * Logout - destroy session
 */
export async function handleLogout(request: Request, env: Env): Promise<Response> {
  const { deleteSession, getSessionToken, deleteSessionCookie } = await import('../utils/session');

  const token = getSessionToken(request);
  if (token) {
    await deleteSession(env, token);
  }

  const response = redirect(env.FRONTEND_URL);
  response.headers.append('Set-Cookie', deleteSessionCookie());

  return response;
}

/**
 * Get current user from session
 */
export async function handleMe(request: Request, env: Env): Promise<Response> {
  const { getUserFromSession } = await import('../utils/session');
  const { jsonSuccess, jsonError } = await import('../utils/response');

  const user = await getUserFromSession(env, request);

  if (!user) {
    return jsonError('Not authenticated', 401);
  }

  // Don't send sensitive data to frontend
  const { stripe_customer_id, ...publicUser } = user;

  return jsonSuccess(publicUser);
}
