'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { profileApi } from '@/lib/api';
import type { UpdateProfileRequest } from '@dig/shared';

export default function EditProfilePage() {
  const { user, loading: authLoading, refreshUser, getAvatarUrl } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const welcome = searchParams.get('welcome');

  const [formData, setFormData] = useState<UpdateProfileRequest>({
    custom_avatar_url: '',
    tagline: '',
    bio: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login?redirect=/profile/edit');
      return;
    }

    if (user) {
      setFormData({
        custom_avatar_url: user.custom_avatar_url || '',
        tagline: user.tagline || '',
        bio: user.bio || '',
      });
    }
  }, [user, authLoading, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await profileApi.updateProfile(formData);
      await refreshUser();
      setSuccess(true);

      // Redirect to profile after 1.5 seconds
      setTimeout(() => {
        router.push('/profile');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
        <div className="container max-w-2xl">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-8" />
            <div className="card">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="container max-w-2xl">
        {welcome && (
          <div className="mb-6 p-4 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-lg">
            <h2 className="text-lg font-semibold text-primary-900 dark:text-primary-100 mb-2">
              Welcome to DIG! 🎉
            </h2>
            <p className="text-primary-700 dark:text-primary-300">
              Take a moment to set up your profile and tell us about yourself!
            </p>
          </div>
        )}

        <h1 className="text-4xl font-bold mb-2 text-gray-900 dark:text-white">
          Edit Profile
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          Customize your profile to let other members know more about you.
        </p>

        <div className="card">
          {success && (
            <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <p className="text-green-600 dark:text-green-400">
                ✅ Profile updated successfully! Redirecting...
              </p>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Current Avatar Preview */}
          <div className="mb-6 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Current Avatar</p>
            <img
              src={getAvatarUrl()}
              alt="Current avatar"
              className="w-24 h-24 rounded-full mx-auto border-4 border-gray-200 dark:border-gray-700"
            />
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
              {user.custom_avatar_url ? 'Using custom avatar' : 'Using Discord avatar'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Custom Avatar URL */}
            <div>
              <label htmlFor="custom_avatar_url" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Custom Avatar URL
              </label>
              <input
                type="url"
                id="custom_avatar_url"
                value={formData.custom_avatar_url || ''}
                onChange={(e) => setFormData({ ...formData, custom_avatar_url: e.target.value || null })}
                className="input"
                placeholder="https://example.com/avatar.png (leave empty to use Discord avatar)"
              />
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                Leave empty to continue using your Discord avatar. Must be a valid image URL.
              </p>
            </div>

            {/* Tagline */}
            <div>
              <label htmlFor="tagline" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Tagline
              </label>
              <input
                type="text"
                id="tagline"
                value={formData.tagline || ''}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                maxLength={100}
                className="input"
                placeholder="Full-stack developer | Open source enthusiast"
              />
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                {formData.tagline?.length || 0}/100 characters
              </p>
            </div>

            {/* Bio */}
            <div>
              <label htmlFor="bio" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bio
              </label>
              <textarea
                id="bio"
                rows={6}
                value={formData.bio || ''}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                maxLength={500}
                className="textarea"
                placeholder="Tell us about yourself, your interests, skills, and what you're working on..."
              />
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                {formData.bio?.length || 0}/500 characters
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                onClick={() => router.push('/profile')}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
