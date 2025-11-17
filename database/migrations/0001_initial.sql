-- Initial database schema for DIG RSO
-- Cloudflare D1 Database

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    discord_id TEXT NOT NULL UNIQUE,
    discord_username TEXT NOT NULL,
    discord_avatar TEXT NOT NULL,
    email TEXT,
    custom_avatar_url TEXT,
    tagline TEXT,
    bio TEXT,
    role TEXT NOT NULL DEFAULT 'Member' CHECK(role IN ('Member', 'Officer', 'Admin')),
    membership_status TEXT NOT NULL DEFAULT 'Inactive' CHECK(membership_status IN ('Active', 'Inactive')),
    stripe_customer_id TEXT UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Events table
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    date DATETIME NOT NULL,
    location TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_users_discord_id ON users(discord_id);
CREATE INDEX IF NOT EXISTS idx_users_stripe_customer ON users(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_users_membership_status ON users(membership_status);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(date);

-- Insert sample events (optional, for initial content)
INSERT INTO events (title, description, date, location) VALUES
    ('DIG Kickoff Meeting', 'Join us for our first meeting of the semester! Meet the team, learn about upcoming projects, and get involved.', '2024-01-15 18:00:00', 'HEC 101'),
    ('Web Development Workshop', 'Learn modern web development with React and Next.js. Perfect for beginners and intermediate developers.', '2024-01-22 19:00:00', 'Engineering Building 2, Room 215'),
    ('Hackathon Planning', 'Help us plan our annual hackathon! We need your ideas for themes, prizes, and activities.', '2024-02-05 18:30:00', 'Student Union, Room 316'),
    ('Guest Speaker: AI in Industry', 'Hear from industry professionals about the latest trends in artificial intelligence and machine learning.', '2024-02-19 17:00:00', 'Virtual (Discord)'),
    ('Cloud Infrastructure Talk', 'Deep dive into cloud platforms like AWS, Azure, and Cloudflare. Learn best practices and architecture patterns.', '2024-03-04 18:00:00', 'HEC 101'),
    ('DIG Spring Showcase', 'Showcase your projects to the UCF community! Demos, presentations, and networking.', '2024-04-15 16:00:00', 'Engineering Atrium');

-- Insert sample admin user (you'll need to update with real Discord ID)
-- This is commented out - you should create the first admin by manually updating after first OAuth login
-- INSERT INTO users (discord_id, discord_username, discord_avatar, role, membership_status) VALUES
--     ('YOUR_DISCORD_ID', 'admin', 'avatar_hash', 'Admin', 'Active');
