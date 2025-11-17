/**
 * Contact form handler
 */

import type { Env, ContactFormRequest } from '@dig/shared';
import { jsonSuccess, jsonError } from '../utils/response';

/**
 * Handle contact form submission
 * In a production environment, this would send an email or create a ticket
 * For now, it logs the message and returns success
 */
export async function handleContactForm(request: Request, env: Env): Promise<Response> {
  try {
    const body = await request.json<ContactFormRequest>();

    // Validate input
    if (!body.name || body.name.trim().length === 0) {
      return jsonError('Name is required', 400);
    }

    if (!body.email || !isValidEmail(body.email)) {
      return jsonError('Valid email is required', 400);
    }

    if (!body.message || body.message.trim().length === 0) {
      return jsonError('Message is required', 400);
    }

    if (body.message.length > 2000) {
      return jsonError('Message must be 2000 characters or less', 400);
    }

    // Log the contact form submission
    console.log('Contact form submission:', {
      name: body.name,
      email: body.email,
      message: body.message,
      timestamp: new Date().toISOString(),
    });

    // TODO: In production, implement one of the following:
    // 1. Send email using a service like SendGrid, Mailgun, or Resend
    // 2. Post to a Discord webhook for notifications
    // 3. Store in a database table for review
    // 4. Create a ticket in a support system

    // Example Discord webhook implementation:
    /*
    if (env.DISCORD_WEBHOOK_URL) {
      await fetch(env.DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          embeds: [{
            title: '📬 New Contact Form Submission',
            color: 0x5865F2,
            fields: [
              { name: 'Name', value: body.name, inline: true },
              { name: 'Email', value: body.email, inline: true },
              { name: 'Message', value: body.message },
            ],
            timestamp: new Date().toISOString(),
          }],
        }),
      });
    }
    */

    return jsonSuccess({
      message: 'Thank you for your message! We will get back to you soon.',
    });

  } catch (error) {
    console.error('Error processing contact form:', error);
    return jsonError('Internal server error', 500);
  }
}

/**
 * Simple email validation
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
