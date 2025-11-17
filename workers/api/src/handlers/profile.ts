/**
 * Profile management handlers
 */

import type { Env, UpdateProfileRequest } from '@dig/shared';
import { getUserFromSession } from '../utils/session';
import { jsonSuccess, jsonError } from '../utils/response';

/**
 * Update current user's profile
 */
export async function handleUpdateProfile(request: Request, env: Env): Promise<Response> {
  const currentUser = await getUserFromSession(env, request);

  if (!currentUser) {
    return jsonError('Not authenticated', 401);
  }

  try {
    const body = await request.json<UpdateProfileRequest>();

    // Validate input
    if (body.tagline && body.tagline.length > 100) {
      return jsonError('Tagline must be 100 characters or less', 400);
    }

    if (body.bio && body.bio.length > 500) {
      return jsonError('Bio must be 500 characters or less', 400);
    }

    // Validate URL if custom avatar is provided
    if (body.custom_avatar_url) {
      try {
        new URL(body.custom_avatar_url);
      } catch {
        return jsonError('Invalid avatar URL', 400);
      }
    }

    // Build update query dynamically based on provided fields
    const updates: string[] = [];
    const values: any[] = [];

    if (body.custom_avatar_url !== undefined) {
      updates.push('custom_avatar_url = ?');
      values.push(body.custom_avatar_url);
    }

    if (body.tagline !== undefined) {
      updates.push('tagline = ?');
      values.push(body.tagline);
    }

    if (body.bio !== undefined) {
      updates.push('bio = ?');
      values.push(body.bio);
    }

    if (updates.length === 0) {
      return jsonError('No fields to update', 400);
    }

    values.push(currentUser.id);

    await env.DB.prepare(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`
    ).bind(...values).run();

    // Fetch updated user
    const updatedUser = await env.DB.prepare(
      'SELECT * FROM users WHERE id = ?'
    ).bind(currentUser.id).first();

    if (!updatedUser) {
      return jsonError('Failed to fetch updated profile', 500);
    }

    // Don't send sensitive data
    const { stripe_customer_id, ...publicUser } = updatedUser as any;

    return jsonSuccess(publicUser);

  } catch (error) {
    console.error('Error updating profile:', error);
    return jsonError('Internal server error', 500);
  }
}

/**
 * Get current user's full profile (including edit capabilities)
 */
export async function handleGetProfile(request: Request, env: Env): Promise<Response> {
  const currentUser = await getUserFromSession(env, request);

  if (!currentUser) {
    return jsonError('Not authenticated', 401);
  }

  // Don't send sensitive data
  const { stripe_customer_id, ...publicUser } = currentUser;

  return jsonSuccess(publicUser);
}
