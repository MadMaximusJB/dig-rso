'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Event } from '@dig/shared';
import { eventsApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

export default function Home() {
  const { user, login } = useAuth();
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUpcomingEvents() {
      try {
        const events = await eventsApi.getUpcomingEvents();
        setUpcomingEvents(events);
      } catch (error) {
        console.error('Failed to fetch events:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchUpcomingEvents();
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 to-primary-800 text-white py-20">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              Digital Innovation Group
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-primary-100">
              UCF&apos;s Premier Student Organization for Modern Software Development
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Link href="/events" className="btn bg-white text-primary-600 hover:bg-gray-100">
                  View Events
                </Link>
              ) : (
                <button onClick={() => login()} className="btn bg-white text-primary-600 hover:bg-gray-100">
                  Join DIG
                </button>
              )}
              <Link href="/contact" className="btn bg-primary-700 hover:bg-primary-600">
                Contact Us
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 bg-white dark:bg-gray-800">
        <div className="container">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-6 text-gray-900 dark:text-white">
              Our Mission
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
              We empower UCF students to learn, build, and innovate through collaborative
              software development projects, workshops, and industry connections. Our community
              brings together passionate developers, designers, and tech enthusiasts to create
              meaningful solutions and grow together.
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 mt-12">
            <div className="card text-center">
              <div className="text-4xl mb-4">💻</div>
              <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                Learn & Build
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Hands-on workshops covering modern technologies like React, Next.js, cloud platforms, and more.
              </p>
            </div>

            <div className="card text-center">
              <div className="text-4xl mb-4">🤝</div>
              <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                Collaborate
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Work on real projects with fellow students and contribute to open-source initiatives.
              </p>
            </div>

            <div className="card text-center">
              <div className="text-4xl mb-4">🚀</div>
              <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                Innovate
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Participate in hackathons, competitions, and innovation challenges to push your limits.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events Section */}
      <section className="py-16 bg-gray-50 dark:bg-gray-900">
        <div className="container">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Upcoming Events
            </h2>
            <Link
              href="/events"
              className="text-primary-600 hover:text-primary-700 font-medium"
            >
              View All →
            </Link>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card animate-pulse">
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : upcomingEvents.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-6">
              {upcomingEvents.map((event) => (
                <div key={event.id} className="card hover:shadow-xl transition-shadow">
                  <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                    {event.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                    {event.description}
                  </p>
                  <div className="text-sm text-gray-500 dark:text-gray-500 space-y-1">
                    <p>📅 {new Date(event.date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}</p>
                    <p>📍 {event.location}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <p>No upcoming events at the moment. Check back soon!</p>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      {!user && (
        <section className="py-16 bg-primary-600 text-white">
          <div className="container">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Ready to Get Started?
              </h2>
              <p className="text-xl mb-8 text-primary-100">
                Join Digital Innovation Group today and start building the future with us.
              </p>
              <button onClick={() => login()} className="btn bg-white text-primary-600 hover:bg-gray-100 text-lg">
                Join with Discord
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
