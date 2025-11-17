/**
 * API client for DIG Workers backend
 */

import type { User, PublicUser, Event, ApiResponse, UpdateProfileRequest, ContactFormRequest } from '@dig/shared';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787';

/**
 * Make an API request with credentials
 */
async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await response.json() as ApiResponse<T>;

  if (!data.success) {
    throw new Error(data.error || 'API request failed');
  }

  return data.data as T;
}

// Auth API
export const authApi = {
  async getMe(): Promise<User | null> {
    try {
      return await apiRequest<User>('/api/auth/me');
    } catch (error) {
      return null;
    }
  },

  getLoginUrl(returnTo?: string): string {
    const url = new URL(`${API_URL}/api/auth/login`);
    if (returnTo) {
      url.searchParams.set('return_to', returnTo);
    }
    return url.toString();
  },

  async logout(): Promise<void> {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  },
};

// Profile API
export const profileApi = {
  async getProfile(): Promise<User> {
    return await apiRequest<User>('/api/profile');
  },

  async updateProfile(updates: UpdateProfileRequest): Promise<User> {
    return await apiRequest<User>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },
};

// Members API
export const membersApi = {
  async getMembers(): Promise<PublicUser[]> {
    return await apiRequest<PublicUser[]>('/api/members');
  },

  async getMember(id: number): Promise<PublicUser> {
    return await apiRequest<PublicUser>(`/api/members/${id}`);
  },
};

// Events API
export const eventsApi = {
  async getEvents(): Promise<Event[]> {
    return await apiRequest<Event[]>('/api/events');
  },

  async getUpcomingEvents(): Promise<Event[]> {
    return await apiRequest<Event[]>('/api/events/upcoming');
  },

  async getEvent(id: number): Promise<Event> {
    return await apiRequest<Event>(`/api/events/${id}`);
  },
};

// Contact API
export const contactApi = {
  async submitContactForm(data: ContactFormRequest): Promise<{ message: string }> {
    return await apiRequest<{ message: string }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// Subscription API
export const subscriptionApi = {
  async createCheckoutSession(plan: 'semester' | 'yearly'): Promise<{ checkout_url: string; session_id: string }> {
    return await apiRequest<{ checkout_url: string; session_id: string }>('/api/subscription/create-checkout', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
  },

  async getSubscriptionStatus(): Promise<{ membership_status: string; has_active_subscription: boolean }> {
    return await apiRequest<{ membership_status: string; has_active_subscription: boolean }>('/api/subscription/status');
  },
};
