/**
 * Events API handlers
 */

import type { Env, Event } from '@dig/shared';
import { jsonSuccess, jsonError } from '../utils/response';

/**
 * Get all events (public endpoint, no auth required)
 * Returns events sorted by date
 */
export async function handleGetEvents(request: Request, env: Env): Promise<Response> {
  try {
    const result = await env.DB.prepare(
      `SELECT id, title, description, date, location, created_at
       FROM events
       ORDER BY date ASC`
    ).all<Event>();

    if (!result.success) {
      return jsonError('Failed to fetch events', 500);
    }

    return jsonSuccess(result.results);

  } catch (error) {
    console.error('Error fetching events:', error);
    return jsonError('Internal server error', 500);
  }
}

/**
 * Get upcoming events only (public endpoint)
 * Returns events from today onwards
 */
export async function handleGetUpcomingEvents(request: Request, env: Env): Promise<Response> {
  try {
    const now = new Date().toISOString();

    const result = await env.DB.prepare(
      `SELECT id, title, description, date, location, created_at
       FROM events
       WHERE date >= ?
       ORDER BY date ASC
       LIMIT 3`
    ).bind(now).all<Event>();

    if (!result.success) {
      return jsonError('Failed to fetch upcoming events', 500);
    }

    return jsonSuccess(result.results);

  } catch (error) {
    console.error('Error fetching upcoming events:', error);
    return jsonError('Internal server error', 500);
  }
}

/**
 * Get a specific event by ID (public endpoint)
 */
export async function handleGetEvent(request: Request, env: Env, eventId: string): Promise<Response> {
  try {
    const event = await env.DB.prepare(
      `SELECT id, title, description, date, location, created_at
       FROM events
       WHERE id = ?`
    ).bind(eventId).first<Event>();

    if (!event) {
      return jsonError('Event not found', 404);
    }

    return jsonSuccess(event);

  } catch (error) {
    console.error('Error fetching event:', error);
    return jsonError('Internal server error', 500);
  }
}
