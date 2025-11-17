/**
 * Stripe Webhook Handler Worker
 * Processes Stripe events and updates user membership status + Discord roles
 */

import type { Env, User } from '@dig/shared';

const DISCORD_API_BASE = 'https://discord.com/api/v10';

interface StripeEvent {
  id: string;
  type: string;
  data: {
    object: any;
  };
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    try {
      // Verify Stripe webhook signature
      const signature = request.headers.get('stripe-signature');
      if (!signature) {
        console.error('No stripe-signature header');
        return new Response('No signature', { status: 400 });
      }

      const body = await request.text();

      // For production, implement proper signature verification
      // This is a simplified version - Stripe signature verification requires
      // computing HMAC with webhook secret
      const isValid = await verifyStripeSignature(body, signature, env.STRIPE_WEBHOOK_SECRET);

      if (!isValid) {
        console.error('Invalid signature');
        return new Response('Invalid signature', { status: 401 });
      }

      const event = JSON.parse(body) as StripeEvent;

      console.log('Received Stripe event:', event.type);

      // Handle different event types
      switch (event.type) {
        case 'checkout.session.completed':
          await handleCheckoutCompleted(event, env);
          break;

        case 'customer.subscription.created':
        case 'customer.subscription.updated':
          await handleSubscriptionUpdated(event, env);
          break;

        case 'customer.subscription.deleted':
        case 'invoice.payment_failed':
          await handleSubscriptionCancelled(event, env);
          break;

        default:
          console.log('Unhandled event type:', event.type);
      }

      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });

    } catch (error) {
      console.error('Webhook error:', error);
      return new Response('Webhook error', { status: 500 });
    }
  },
};

/**
 * Handle successful checkout
 */
async function handleCheckoutCompleted(event: StripeEvent, env: Env): Promise<void> {
  const session = event.data.object;
  const customerId = session.customer;
  const userId = session.metadata?.user_id;
  const discordId = session.metadata?.discord_id;

  if (!userId || !discordId) {
    console.error('Missing user metadata in checkout session');
    return;
  }

  console.log(`Checkout completed for user ${userId}`);

  // Update user membership status
  await env.DB.prepare(
    `UPDATE users SET membership_status = 'Active' WHERE id = ?`
  ).bind(userId).run();

  // Add Discord role
  await addDiscordRole(discordId, env);
}

/**
 * Handle subscription created or updated
 */
async function handleSubscriptionUpdated(event: StripeEvent, env: Env): Promise<void> {
  const subscription = event.data.object;
  const customerId = subscription.customer;
  const status = subscription.status;

  // Get user by Stripe customer ID
  const user = await env.DB.prepare(
    'SELECT * FROM users WHERE stripe_customer_id = ?'
  ).bind(customerId).first<User>();

  if (!user) {
    console.error('User not found for customer:', customerId);
    return;
  }

  console.log(`Subscription ${status} for user ${user.id}`);

  // Update membership based on subscription status
  if (status === 'active' || status === 'trialing') {
    await env.DB.prepare(
      `UPDATE users SET membership_status = 'Active' WHERE id = ?`
    ).bind(user.id).run();

    await addDiscordRole(user.discord_id, env);
  } else {
    await env.DB.prepare(
      `UPDATE users SET membership_status = 'Inactive' WHERE id = ?`
    ).bind(user.id).run();

    await removeDiscordRole(user.discord_id, env);
  }
}

/**
 * Handle subscription cancelled or payment failed
 */
async function handleSubscriptionCancelled(event: StripeEvent, env: Env): Promise<void> {
  const object = event.data.object;
  const customerId = object.customer;

  // Get user by Stripe customer ID
  const user = await env.DB.prepare(
    'SELECT * FROM users WHERE stripe_customer_id = ?'
  ).bind(customerId).first<User>();

  if (!user) {
    console.error('User not found for customer:', customerId);
    return;
  }

  console.log(`Subscription cancelled for user ${user.id}`);

  // Update membership status to Inactive
  await env.DB.prepare(
    `UPDATE users SET membership_status = 'Inactive' WHERE id = ?`
  ).bind(user.id).run();

  // Remove Discord role
  await removeDiscordRole(user.discord_id, env);
}

/**
 * Add Active Member role to Discord user
 */
async function addDiscordRole(discordId: string, env: Env): Promise<void> {
  try {
    const response = await fetch(
      `${DISCORD_API_BASE}/guilds/${env.DISCORD_GUILD_ID}/members/${discordId}/roles/${env.DISCORD_MEMBER_ROLE_ID}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      console.error('Failed to add Discord role:', await response.text());
    } else {
      console.log(`Added Discord role to user ${discordId}`);
    }
  } catch (error) {
    console.error('Error adding Discord role:', error);
  }
}

/**
 * Remove Active Member role from Discord user
 */
async function removeDiscordRole(discordId: string, env: Env): Promise<void> {
  try {
    const response = await fetch(
      `${DISCORD_API_BASE}/guilds/${env.DISCORD_GUILD_ID}/members/${discordId}/roles/${env.DISCORD_MEMBER_ROLE_ID}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
        },
      }
    );

    if (!response.ok) {
      console.error('Failed to remove Discord role:', await response.text());
    } else {
      console.log(`Removed Discord role from user ${discordId}`);
    }
  } catch (error) {
    console.error('Error removing Discord role:', error);
  }
}

/**
 * Verify Stripe webhook signature
 * Note: This is a simplified version. For production, use a proper
 * Stripe library or implement full HMAC SHA256 verification
 */
async function verifyStripeSignature(
  payload: string,
  signature: string,
  secret: string
): Promise<boolean> {
  try {
    // Parse signature header
    const signatures = signature.split(',').reduce((acc, part) => {
      const [key, value] = part.split('=');
      acc[key] = value;
      return acc;
    }, {} as Record<string, string>);

    const timestamp = signatures.t;
    const expectedSignature = signatures.v1;

    if (!timestamp || !expectedSignature) {
      return false;
    }

    // Create signed payload
    const signedPayload = `${timestamp}.${payload}`;

    // Compute HMAC SHA256
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const signatureBuffer = await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(signedPayload)
    );

    // Convert to hex
    const computedSignature = Array.from(new Uint8Array(signatureBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    // Compare signatures (constant-time comparison would be better for production)
    return computedSignature === expectedSignature;

  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}
