/**
 * Members API handlers
 */

import type { Env, User, PublicUser } from '@dig/shared';
import { getUserAvatarUrl } from '@dig/shared';
import { getUserFromSession } from '../utils/session';
import { jsonSuccess, jsonError } from '../utils/response';

/**
 * Get all members (public profiles only)
 * Requires authentication
 */
export async function handleGetMembers(request: Request, env: Env): Promise<Response> {
  const currentUser = await getUserFromSession(env, request);

  if (!currentUser) {
    return jsonError('Not authenticated', 401);
  }

  try {
    // Fetch all users, sorted by role (Admin, Officer, Member) and then by username
    const result = await env.DB.prepare(
      `SELECT id, discord_id, discord_username, discord_avatar, custom_avatar_url,
              tagline, bio, role, membership_status
       FROM users
       ORDER BY
         CASE role
           WHEN 'Admin' THEN 1
           WHEN 'Officer' THEN 2
           WHEN 'Member' THEN 3
         END,
         discord_username ASC`
    ).all<User>();

    if (!result.success) {
      return jsonError('Failed to fetch members', 500);
    }

    // Transform to public user format
    const publicUsers: PublicUser[] = result.results.map(user => ({
      id: user.id,
      discord_username: user.discord_username,
      avatar_url: getUserAvatarUrl(user),
      tagline: user.tagline,
      bio: user.bio,
      role: user.role,
      membership_status: user.membership_status,
    }));

    return jsonSuccess(publicUsers);

  } catch (error) {
    console.error('Error fetching members:', error);
    return jsonError('Internal server error', 500);
  }
}

/**
 * Get a specific member by ID
 * Requires authentication
 */
export async function handleGetMember(request: Request, env: Env, memberId: string): Promise<Response> {
  const currentUser = await getUserFromSession(env, request);

  if (!currentUser) {
    return jsonError('Not authenticated', 401);
  }

  try {
    const user = await env.DB.prepare(
      `SELECT id, discord_id, discord_username, discord_avatar, custom_avatar_url,
              tagline, bio, role, membership_status
       FROM users
       WHERE id = ?`
    ).bind(memberId).first<User>();

    if (!user) {
      return jsonError('Member not found', 404);
    }

    const publicUser: PublicUser = {
      id: user.id,
      discord_username: user.discord_username,
      avatar_url: getUserAvatarUrl(user),
      tagline: user.tagline,
      bio: user.bio,
      role: user.role,
      membership_status: user.membership_status,
    };

    return jsonSuccess(publicUser);

  } catch (error) {
    console.error('Error fetching member:', error);
    return jsonError('Internal server error', 500);
  }
}
