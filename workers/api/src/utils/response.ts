/**
 * Standard API response utilities
 */

import type { ApiResponse } from '@dig/shared';

/**
 * Create a JSON success response
 */
export function jsonSuccess<T>(data: T, status = 200): Response {
  const response: ApiResponse<T> = {
    success: true,
    data,
  };

  return new Response(JSON.stringify(response), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

/**
 * Create a JSON error response
 */
export function jsonError(error: string, status = 400): Response {
  const response: ApiResponse = {
    success: false,
    error,
  };

  return new Response(JSON.stringify(response), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

/**
 * Create a redirect response
 */
export function redirect(url: string): Response {
  return Response.redirect(url, 302);
}
