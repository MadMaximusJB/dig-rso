// Shared TypeScript types for DIG RSO project

export type UserRole = 'Member' | 'Officer' | 'Admin';
export type MembershipStatus = 'Active' | 'Inactive';

export interface User {
  id: number;
  discord_id: string;
  discord_username: string;
  discord_avatar: string;
  email: string | null;
  custom_avatar_url: string | null;
  tagline: string | null;
  bio: string | null;
  role: UserRole;
  membership_status: MembershipStatus;
  stripe_customer_id: string | null;
  created_at: string;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  date: string;
  location: string;
  created_at: string;
}

export interface Session {
  user_id: number;
  discord_id: string;
  created_at: number;
  expires_at: number;
}

export interface PublicUser {
  id: number;
  discord_username: string;
  avatar_url: string; // Either custom_avatar_url or Discord avatar
  tagline: string | null;
  bio: string | null;
  role: UserRole;
  membership_status: MembershipStatus;
}

export interface UpdateProfileRequest {
  custom_avatar_url?: string | null;
  tagline?: string;
  bio?: string;
}

export interface ContactFormRequest {
  name: string;
  email: string;
  message: string;
}

export interface StripeWebhookEvent {
  type: string;
  data: {
    object: {
      id: string;
      customer: string;
      subscription: string;
      status?: string;
    };
  };
}

// Discord OAuth types
export interface DiscordUser {
  id: string;
  username: string;
  avatar: string;
  email?: string;
  discriminator: string;
}

export interface DiscordTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// Environment types for Workers
export interface Env {
  // KV Namespaces
  SESSIONS: KVNamespace;

  // D1 Database
  DB: D1Database;

  // Discord OAuth
  DISCORD_CLIENT_ID: string;
  DISCORD_CLIENT_SECRET: string;
  DISCORD_REDIRECT_URI: string;
  DISCORD_BOT_TOKEN: string;
  DISCORD_GUILD_ID: string;
  DISCORD_MEMBER_ROLE_ID: string;

  // Stripe
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  STRIPE_SEMESTER_PRICE_ID: string;
  STRIPE_YEARLY_PRICE_ID: string;

  // Application
  FRONTEND_URL: string;
  JWT_SECRET: string;
}

// Helper to get full Discord avatar URL
export function getDiscordAvatarUrl(discordId: string, avatarHash: string): string {
  if (!avatarHash) {
    // Default Discord avatar
    const defaultAvatar = parseInt(discordId) % 5;
    return `https://cdn.discordapp.com/embed/avatars/${defaultAvatar}.png`;
  }
  return `https://cdn.discordapp.com/avatars/${discordId}/${avatarHash}.png`;
}

// Helper to get user's display avatar
export function getUserAvatarUrl(user: User): string {
  if (user.custom_avatar_url) {
    return user.custom_avatar_url;
  }
  return getDiscordAvatarUrl(user.discord_id, user.discord_avatar);
}
