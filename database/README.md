# Database Migrations

This directory contains D1 database migrations for the DIG RSO project.

## Schema Overview

### Users Table
Stores all user information including Discord data, custom profile fields, role, and membership status.

### Events Table
Stores event information for the events page.

## Running Migrations

### Local Development
```bash
# Create D1 database (first time only)
wrangler d1 create dig-db

# Run migration locally
wrangler d1 execute dig-db --local --file=./database/migrations/0001_initial.sql
```

### Production
```bash
# Run migration in production
wrangler d1 execute dig-db --remote --file=./database/migrations/0001_initial.sql
```

## Creating New Migrations

1. Create a new file: `database/migrations/XXXX_description.sql`
2. Use incrementing numbers (0002, 0003, etc.)
3. Always use `IF NOT EXISTS` for CREATE statements
4. Test locally before deploying to production

## Manual Database Operations

```bash
# Query database locally
wrangler d1 execute dig-db --local --command="SELECT * FROM users"

# Query database in production
wrangler d1 execute dig-db --remote --command="SELECT * FROM users"
```

## First Admin Setup

After your first Discord OAuth login, manually promote yourself to admin:

```bash
wrangler d1 execute dig-db --remote --command="UPDATE users SET role = 'Admin', membership_status = 'Active' WHERE discord_id = 'YOUR_DISCORD_ID'"
```
