/**
 * Main API Worker for DIG RSO
 * Routes all API requests to appropriate handlers
 */

import type { Env } from '@dig/shared';
import { handleCorsPreflightRequest, addCorsHeaders } from './utils/cors';
import { jsonError } from './utils/response';

// Import handlers
import { handleLogin, handleCallback, handleLogout, handleMe } from './handlers/auth';
import { handleGetMembers, handleGetMember } from './handlers/members';
import { handleGetProfile, handleUpdateProfile } from './handlers/profile';
import { handleGetEvents, handleGetUpcomingEvents, handleGetEvent } from './handlers/events';
import { handleContactForm } from './handlers/contact';
import { handleCreateCheckoutSession, handleGetSubscriptionStatus } from './handlers/subscription';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // Handle CORS preflight
    if (method === 'OPTIONS') {
      return handleCorsPreflightRequest(env);
    }

    try {
      let response: Response;

      // Auth routes
      if (path === '/api/auth/login' && method === 'GET') {
        response = await handleLogin(request, env);
      }
      else if (path === '/api/auth/callback' && method === 'GET') {
        response = await handleCallback(request, env);
      }
      else if (path === '/api/auth/logout' && method === 'POST') {
        response = await handleLogout(request, env);
      }
      else if (path === '/api/auth/me' && method === 'GET') {
        response = await handleMe(request, env);
      }

      // Profile routes
      else if (path === '/api/profile' && method === 'GET') {
        response = await handleGetProfile(request, env);
      }
      else if (path === '/api/profile' && method === 'PUT') {
        response = await handleUpdateProfile(request, env);
      }

      // Members routes
      else if (path === '/api/members' && method === 'GET') {
        response = await handleGetMembers(request, env);
      }
      else if (path.startsWith('/api/members/') && method === 'GET') {
        const memberId = path.split('/')[3];
        response = await handleGetMember(request, env, memberId);
      }

      // Events routes (public)
      else if (path === '/api/events' && method === 'GET') {
        response = await handleGetEvents(request, env);
      }
      else if (path === '/api/events/upcoming' && method === 'GET') {
        response = await handleGetUpcomingEvents(request, env);
      }
      else if (path.startsWith('/api/events/') && method === 'GET') {
        const eventId = path.split('/')[3];
        response = await handleGetEvent(request, env, eventId);
      }

      // Contact route (public)
      else if (path === '/api/contact' && method === 'POST') {
        response = await handleContactForm(request, env);
      }

      // Subscription routes
      else if (path === '/api/subscription/create-checkout' && method === 'POST') {
        response = await handleCreateCheckoutSession(request, env);
      }
      else if (path === '/api/subscription/status' && method === 'GET') {
        response = await handleGetSubscriptionStatus(request, env);
      }

      // Health check
      else if (path === '/health' && method === 'GET') {
        response = new Response('OK', { status: 200 });
      }

      // 404 Not Found
      else {
        response = jsonError('Not found', 404);
      }

      // Add CORS headers to response
      return addCorsHeaders(response, env);

    } catch (error) {
      console.error('Unhandled error:', error);
      const response = jsonError('Internal server error', 500);
      return addCorsHeaders(response, env);
    }
  },
};
