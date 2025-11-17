'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import type { PublicUser } from '@dig/shared';
import { membersApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

export default function MemberDetailPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const [member, setMember] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login?redirect=/members');
      return;
    }

    if (user && params.id) {
      fetchMember();
    }
  }, [user, authLoading, params.id, router]);

  async function fetchMember() {
    try {
      const data = await membersApi.getMember(Number(params.id));
      setMember(data);
    } catch (err) {
      setError('Failed to load member details.');
      console.error('Error fetching member:', err);
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
        <div className="container max-w-3xl">
          <div className="animate-pulse">
            <div className="w-32 h-32 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-6" />
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mx-auto mb-4" />
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mx-auto mb-8" />
            <div className="card">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !member) {
    if (error) {
      return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
          <div className="container max-w-3xl">
            <div className="card bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
              <p className="text-red-600 dark:text-red-400">{error}</p>
            </div>
            <Link href="/members" className="mt-4 inline-block text-primary-600 hover:text-primary-700">
              ← Back to Members
            </Link>
          </div>
        </div>
      );
    }
    return null;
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
        <Link href="/members" className="inline-block mb-6 text-primary-600 hover:text-primary-700">
          ← Back to Members
        </Link>

        <div className="card text-center mb-6">
          {/* Avatar */}
          <div className="relative inline-block">
            <img
              src={member.avatar_url}
              alt={member.discord_username}
              className="w-32 h-32 rounded-full mx-auto mb-4 border-4 border-gray-200 dark:border-gray-700"
            />
            <div
              className={`absolute bottom-4 right-0 w-6 h-6 rounded-full border-4 border-white dark:border-gray-800 ${statusColors[member.membership_status]}`}
              title={member.membership_status}
            />
          </div>

          {/* Name */}
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {member.discord_username}
          </h1>

          {/* Role Badge */}
          <span className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${roleColors[member.role]}`}>
            {member.role}
          </span>

          {/* Status */}
          <div className="mt-4">
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
              member.membership_status === 'Active'
                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
            }`}>
              {member.membership_status} Member
            </span>
          </div>
        </div>

        {/* Tagline */}
        {member.tagline && (
          <div className="card mb-6">
            <h2 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
              Tagline
            </h2>
            <p className="text-gray-600 dark:text-gray-400 italic">
              &quot;{member.tagline}&quot;
            </p>
          </div>
        )}

        {/* Bio */}
        {member.bio && (
          <div className="card">
            <h2 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
              About
            </h2>
            <p className="text-gray-600 dark:text-gray-300 whitespace-pre-line">
              {member.bio}
            </p>
          </div>
        )}

        {/* Empty State */}
        {!member.tagline && !member.bio && (
          <div className="card text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">
              This member hasn&apos;t added any additional information yet.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
