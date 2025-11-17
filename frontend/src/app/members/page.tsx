'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { PublicUser } from '@dig/shared';
import { membersApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

export default function MembersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [members, setMembers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login?redirect=/members');
      return;
    }

    if (user) {
      fetchMembers();
    }
  }, [user, authLoading, router]);

  async function fetchMembers() {
    try {
      const data = await membersApi.getMembers();
      setMembers(data);
    } catch (err) {
      setError('Failed to load members. Please try again later.');
      console.error('Error fetching members:', err);
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
        <div className="container">
          <div className="animate-pulse space-y-8">
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
            <div className="grid md:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="card">
                  <div className="w-24 h-24 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-4" />
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3 mx-auto" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect in useEffect
  }

  const officers = members.filter((m) => m.role === 'Admin' || m.role === 'Officer');
  const regularMembers = members.filter((m) => m.role === 'Member');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="container">
        <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-900 dark:text-white">
          Members
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-12">
          Meet the amazing people who make DIG possible!
        </p>

        {error ? (
          <div className="card bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <p className="text-red-600 dark:text-red-400">{error}</p>
          </div>
        ) : (
          <>
            {/* Officers */}
            {officers.length > 0 && (
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
                  Officers & Leadership
                </h2>
                <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {officers.map((member) => (
                    <MemberCard key={member.id} member={member} />
                  ))}
                </div>
              </div>
            )}

            {/* Regular Members */}
            {regularMembers.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
                  Members
                </h2>
                <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {regularMembers.map((member) => (
                    <MemberCard key={member.id} member={member} />
                  ))}
                </div>
              </div>
            )}

            {members.length === 0 && (
              <div className="card text-center py-12">
                <p className="text-gray-500 dark:text-gray-400 text-lg">
                  No members found.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function MemberCard({ member }: { member: PublicUser }) {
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
    <Link href={`/members/${member.id}`}>
      <div className="card hover:shadow-xl transition-all cursor-pointer text-center relative">
        {/* Status Indicator */}
        <div
          className={`absolute top-4 right-4 w-3 h-3 rounded-full ${statusColors[member.membership_status]}`}
          title={member.membership_status}
        />

        {/* Avatar */}
        <img
          src={member.avatar_url}
          alt={member.discord_username}
          className="w-24 h-24 rounded-full mx-auto mb-4 border-4 border-gray-200 dark:border-gray-700"
        />

        {/* Name */}
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          {member.discord_username}
        </h3>

        {/* Role Badge */}
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${roleColors[member.role]}`}>
          {member.role}
        </span>

        {/* Tagline */}
        {member.tagline && (
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 italic line-clamp-2">
            {member.tagline}
          </p>
        )}
      </div>
    </Link>
  );
}
