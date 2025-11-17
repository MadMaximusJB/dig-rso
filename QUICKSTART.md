# Quick Start Guide

Get the DIG website running locally in under 10 minutes!

## Prerequisites

- Node.js 18+ installed
- npm or yarn
- Cloudflare account (free tier)
- Discord account

## 1. Install Dependencies

```bash
# Install Wrangler CLI globally
npm install -g wrangler

# Clone the repository (if not already)
cd dig-rso

# Install all workspace dependencies
npm install
```

## 2. Set Up Discord Application

1. Go to https://discord.com/developers/applications
2. Create new application: "DIG @ UCF Dev"
3. Copy your Client ID
4. Go to OAuth2 → General
5. Copy your Client Secret
6. Add redirect URL: `http://localhost:8787/api/auth/callback`

## 3. Create Cloudflare Resources

```bash
# Login to Cloudflare
wrangler login

# Create KV namespace
wrangler kv:namespace create SESSIONS --preview

# Create D1 database
wrangler d1 create dig-db

# Note the IDs from the output!
```

## 4. Update Configuration

### Update `workers/api/wrangler.toml`:

```toml
kv_namespaces = [
  { binding = "SESSIONS", id = "YOUR_KV_ID", preview_id = "YOUR_PREVIEW_KV_ID" }
]

[[d1_databases]]
binding = "DB"
database_name = "dig-db"
database_id = "YOUR_D1_DATABASE_ID"
```

### Update `workers/stripe/wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "dig-db"
database_id = "YOUR_D1_DATABASE_ID"
```

## 5. Set Up Database

```bash
# Run migrations locally
wrangler d1 execute dig-db --local --file=./database/migrations/0001_initial.sql
```

## 6. Configure Environment Variables

### API Worker

```bash
cd workers/api
cp .env.example .dev.vars
```

Edit `.dev.vars`:
```env
FRONTEND_URL=http://localhost:3000
DISCORD_CLIENT_ID=your_client_id
DISCORD_CLIENT_SECRET=your_client_secret
DISCORD_REDIRECT_URI=http://localhost:8787/api/auth/callback
JWT_SECRET=random_string_here
```

### Frontend

```bash
cd frontend
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8787
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
```

## 7. Start Development Servers

Open 2 terminal windows:

### Terminal 1 - API Worker

```bash
cd workers/api
npm install
npm run dev
```

The API will run on http://localhost:8787

### Terminal 2 - Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend will run on http://localhost:3000

## 8. Test It Out!

1. Open http://localhost:3000 in your browser
2. Click "Login with Discord"
3. Authorize the application
4. You should be redirected back and logged in!

## Next Steps

- Check out `/events` page to see sample events
- Go to `/profile/edit` to customize your profile
- Explore the code in `workers/api/src` and `frontend/src`

## Common Issues

**"Cannot find module '@dig/shared'"**
```bash
cd shared && npm install && cd ..
```

**"KV namespace not found"**
- Make sure you updated the KV namespace IDs in `wrangler.toml`
- Verify with: `wrangler kv:namespace list`

**"Discord OAuth error"**
- Check your redirect URI matches exactly: `http://localhost:8787/api/auth/callback`
- Verify Client ID and Secret in `.dev.vars`

**"Database not found"**
- Run the migration again: `wrangler d1 execute dig-db --local --file=./database/migrations/0001_initial.sql`
- Check D1 database ID in `wrangler.toml`

## Development Tips

### View Database

```bash
# Query users
wrangler d1 execute dig-db --local --command="SELECT * FROM users"

# Query events
wrangler d1 execute dig-db --local --command="SELECT * FROM events"
```

### Clear Sessions

```bash
# List all sessions
wrangler kv:key list --namespace-id=YOUR_KV_ID --local

# Delete a session
wrangler kv:key delete SESSION_TOKEN --namespace-id=YOUR_KV_ID --local
```

### Promote Yourself to Admin

```bash
# Get your Discord ID (enable Developer Mode in Discord, right-click your username)
wrangler d1 execute dig-db --local --command="UPDATE users SET role = 'Admin', membership_status = 'Active' WHERE discord_id = 'YOUR_DISCORD_ID'"
```

### Hot Reload

Both the frontend and API support hot reloading:
- Frontend: Changes automatically reload the page
- API: Wrangler automatically restarts on file changes

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete production deployment instructions.

## Need Help?

- Review [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for technical details
- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for production setup
- Review the code comments - they're extensive!

Happy coding! 🚀
