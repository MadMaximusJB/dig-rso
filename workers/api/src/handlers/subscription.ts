/**
 * Stripe subscription handlers
 */

import type { Env } from '@dig/shared';
import { getUserFromSession } from '../utils/session';
import { jsonSuccess, jsonError } from '../utils/response';

/**
 * Create Stripe Checkout session for subscription
 */
export async function handleCreateCheckoutSession(request: Request, env: Env): Promise<Response> {
  const currentUser = await getUserFromSession(env, request);

  if (!currentUser) {
    return jsonError('Not authenticated', 401);
  }

  try {
    const body = await request.json<{ plan: 'semester' | 'yearly' }>();

    if (!body.plan || !['semester', 'yearly'].includes(body.plan)) {
      return jsonError('Invalid plan. Must be "semester" or "yearly"', 400);
    }

    const priceId = body.plan === 'semester'
      ? env.STRIPE_SEMESTER_PRICE_ID
      : env.STRIPE_YEARLY_PRICE_ID;

    // Create or retrieve Stripe customer
    let customerId = currentUser.stripe_customer_id;

    if (!customerId) {
      // Create new Stripe customer
      const customerResponse = await fetch('https://api.stripe.com/v1/customers', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          email: currentUser.email || '',
          metadata: JSON.stringify({
            user_id: currentUser.id.toString(),
            discord_id: currentUser.discord_id,
          }),
        }),
      });

      if (!customerResponse.ok) {
        console.error('Failed to create Stripe customer:', await customerResponse.text());
        return jsonError('Failed to create customer', 500);
      }

      const customer = await customerResponse.json<{ id: string }>();
      customerId = customer.id;

      // Update user with Stripe customer ID
      await env.DB.prepare(
        'UPDATE users SET stripe_customer_id = ? WHERE id = ?'
      ).bind(customerId, currentUser.id).run();
    }

    // Create Checkout Session
    const checkoutResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        customer: customerId,
        mode: 'subscription',
        'line_items[0][price]': priceId,
        'line_items[0][quantity]': '1',
        success_url: `${env.FRONTEND_URL}/profile?success=true`,
        cancel_url: `${env.FRONTEND_URL}/profile?canceled=true`,
        'metadata[user_id]': currentUser.id.toString(),
        'metadata[discord_id]': currentUser.discord_id,
      }),
    });

    if (!checkoutResponse.ok) {
      console.error('Failed to create checkout session:', await checkoutResponse.text());
      return jsonError('Failed to create checkout session', 500);
    }

    const session = await checkoutResponse.json<{ id: string; url: string }>();

    return jsonSuccess({
      checkout_url: session.url,
      session_id: session.id,
    });

  } catch (error) {
    console.error('Error creating checkout session:', error);
    return jsonError('Internal server error', 500);
  }
}

/**
 * Get current user's subscription status
 */
export async function handleGetSubscriptionStatus(request: Request, env: Env): Promise<Response> {
  const currentUser = await getUserFromSession(env, request);

  if (!currentUser) {
    return jsonError('Not authenticated', 401);
  }

  return jsonSuccess({
    membership_status: currentUser.membership_status,
    has_active_subscription: currentUser.membership_status === 'Active',
  });
}
