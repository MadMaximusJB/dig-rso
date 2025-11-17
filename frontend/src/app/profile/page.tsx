'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { subscriptionApi } from '@/lib/api';

export default function ProfilePage() {
  const { user, loading: authLoading, getAvatarUrl } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loadingCheckout, setLoadingCheckout] = useState(false);

  const success = searchParams.get('success');
  const canceled = searchParams.get('canceled');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login?redirect=/profile');
    }
  }, [user, authLoading, router]);

  const handleSubscribe = async (plan: 'semester' | 'yearly') => {
    if (!user) return;

    setLoadingCheckout(true);
    try {
      const { checkout_url } = await subscriptionApi.createCheckoutSession(plan);
      window.location.href = checkout_url;
    } catch (error) {
      console.error('Failed to create checkout session:', error);
      alert('Failed to create checkout session. Please try again.');
      setLoadingCheckout(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
        <div className="container max-w-3xl">
          <div className="animate-pulse">
            <div className="w-32 h-32 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-6" />
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mx-auto mb-8" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect in useEffect
  }

  const roleColors = {
    Admin: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    Officer: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    Member: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  };

  const statusColors = {
    Active: 'bg-green-500',
    Inactive: 'bg-gray-400',
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="container max-w-3xl">
        {success && (
          <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <p className="text-green-600 dark:text-green-400">
              ✅ Payment successful! Your membership is now active. Your Discord role will be updated shortly.
            </p>
          </div>
        )}

        {canceled && (
          <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-yellow-600 dark:text-yellow-400">
              Payment was canceled. You can try again anytime.
            </p>
          </div>
        )}

        <div className="card text-center mb-6">
          {/* Avatar */}
          <div className="relative inline-block">
            <img
              src={getAvatarUrl()}
              alt={user.discord_username}
              className="w-32 h-32 rounded-full mx-auto mb-4 border-4 border-gray-200 dark:border-gray-700"
            />
            <div
              className={`absolute bottom-4 right-0 w-6 h-6 rounded-full border-4 border-white dark:border-gray-800 ${statusColors[user.membership_status]}`}
              title={user.membership_status}
            />
          </div>

          {/* Name */}
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {user.discord_username}
          </h1>

          {/* Role Badge */}
          <span className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${roleColors[user.role]}`}>
            {user.role}
          </span>

          {/* Status */}
          <div className="mt-4">
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
              user.membership_status === 'Active'
                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
            }`}>
              {user.membership_status} Member
            </span>
          </div>

          {/* Edit Button */}
          <Link href="/profile/edit" className="btn btn-primary mt-6">
            Edit Profile
          </Link>
        </div>

        {/* Tagline */}
        {user.tagline && (
          <div className="card mb-6">
            <h2 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
              Tagline
            </h2>
            <p className="text-gray-600 dark:text-gray-400 italic">
              &quot;{user.tagline}&quot;
            </p>
          </div>
        )}

        {/* Bio */}
        {user.bio && (
          <div className="card mb-6">
            <h2 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
              About Me
            </h2>
            <p className="text-gray-600 dark:text-gray-300 whitespace-pre-line">
              {user.bio}
            </p>
          </div>
        )}

        {/* Membership Section */}
        {user.membership_status === 'Inactive' && (
          <div className="card bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800">
            <h2 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
              Activate Your Membership
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Become an active member and unlock exclusive benefits, priority event registration, and more!
            </p>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
                  Semester Plan
                </h3>
                <p className="text-2xl font-bold text-primary-600 mb-2">$25</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Perfect for trying out membership
                </p>
                <button
                  onClick={() => handleSubscribe('semester')}
                  disabled={loadingCheckout}
                  className="w-full btn btn-primary disabled:opacity-50"
                >
                  {loadingCheckout ? 'Loading...' : 'Subscribe'}
                </button>
              </div>

              <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border-2 border-primary-500">
                <div className="text-xs font-bold text-primary-600 mb-2">BEST VALUE</div>
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
                  Yearly Plan
                </h3>
                <p className="text-2xl font-bold text-primary-600 mb-2">$40</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Save 20% with annual billing
                </p>
                <button
                  onClick={() => handleSubscribe('yearly')}
                  disabled={loadingCheckout}
                  className="w-full btn btn-primary disabled:opacity-50"
                >
                  {loadingCheckout ? 'Loading...' : 'Subscribe'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
