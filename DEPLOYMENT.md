# DIG RSO - Deployment Guide

Complete guide to deploying the Digital Innovation Group @ UCF website and infrastructure.

## Prerequisites

Before deploying, ensure you have:

- [Node.js](https://nodejs.org/) (v18 or later)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) installed globally: `npm install -g wrangler`
- Cloudflare account with access to Workers, Pages, D1, and KV
- Discord application and bot (see Discord Setup below)
- Stripe account (for payments)

## Table of Contents

1. [Discord Setup](#1-discord-setup)
2. [Stripe Setup](#2-stripe-setup)
3. [Cloudflare Setup](#3-cloudflare-setup)
4. [Database Setup](#4-database-setup)
5. [Deploy Workers](#5-deploy-workers)
6. [Deploy Frontend](#6-deploy-frontend)
7. [Deploy Discord Bot](#7-deploy-discord-bot)
8. [Testing](#8-testing)
9. [Troubleshooting](#9-troubleshooting)

---

## 1. Discord Setup

### Create Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and name it "DIG @ UCF"
3. Note your **Client ID** from the "General Information" page

### Configure OAuth2

1. Go to "OAuth2" → "General"
2. Add Redirect URLs:
   - Development: `http://localhost:8787/api/auth/callback`
   - Production: `https://YOUR_API_WORKER_URL/api/auth/callback`
3. Note your **Client Secret**

### Create Discord Bot

1. Go to "Bot" section
2. Click "Add Bot"
3. Enable these Privileged Gateway Intents:
   - Server Members Intent
4. Click "Reset Token" and copy the **Bot Token**

### Invite Bot to Server

1. Go to "OAuth2" → "URL Generator"
2. Select scopes: `bot`, `applications.commands`
3. Select bot permissions: `Manage Roles`
4. Copy the generated URL and open it to invite the bot to your server

### Get IDs

1. Enable Developer Mode in Discord (User Settings → Advanced → Developer Mode)
2. Right-click your server → Copy ID (this is **Guild ID**)
3. Right-click the "Active Member" role → Copy ID (this is **Member Role ID**)
4. Optional: Copy Officer/Admin role IDs

---

## 2. Stripe Setup

### Create Stripe Account

1. Sign up at [Stripe](https://stripe.com)
2. Get your **Secret Key** from Dashboard → Developers → API keys

### Create Products and Prices

1. Go to Products → Add Product
2. Create two products:
   - **Semester Plan**: $25 (or your chosen price)
   - **Yearly Plan**: $40 (or your chosen price)
3. For each product, note the **Price ID** (starts with `price_`)

### Set Up Webhook

1. Go to Developers → Webhooks → Add endpoint
2. Endpoint URL: `https://YOUR_STRIPE_WEBHOOK_WORKER_URL` (you'll get this after deploying)
3. Select events to listen to:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
4. Note your **Webhook Secret** (starts with `whsec_`)

---

## 3. Cloudflare Setup

### Login to Wrangler

```bash
wrangler login
```

### Create KV Namespace

```bash
# Create production KV namespace
wrangler kv:namespace create SESSIONS

# Create preview KV namespace for development
wrangler kv:namespace create SESSIONS --preview
```

Note the namespace IDs from the output.

### Create D1 Database

```bash
wrangler d1 create dig-db
```

Note the database ID from the output.

### Update Wrangler Configuration

Update the following files with your IDs:

**`workers/api/wrangler.toml`**:
```toml
kv_namespaces = [
  { binding = "SESSIONS", id = "YOUR_KV_NAMESPACE_ID", preview_id = "YOUR_PREVIEW_KV_ID" }
]

[[d1_databases]]
binding = "DB"
database_name = "dig-db"
database_id = "YOUR_D1_DATABASE_ID"
```

**`workers/stripe/wrangler.toml`**:
```toml
[[d1_databases]]
binding = "DB"
database_name = "dig-db"
database_id = "YOUR_D1_DATABASE_ID"
```

---

## 4. Database Setup

### Run Migrations Locally (Development)

```bash
cd /path/to/dig-rso
wrangler d1 execute dig-db --local --file=./database/migrations/0001_initial.sql
```

### Run Migrations in Production

```bash
wrangler d1 execute dig-db --remote --file=./database/migrations/0001_initial.sql
```

### Verify Database

```bash
# Check tables were created
wrangler d1 execute dig-db --remote --command="SELECT name FROM sqlite_master WHERE type='table'"

# Check sample events
wrangler d1 execute dig-db --remote --command="SELECT * FROM events"
```

---

## 5. Deploy Workers

### API Worker

1. Set up environment variables:

```bash
cd workers/api

# Copy example env file
cp .env.example .dev.vars

# Edit .dev.vars with your actual values
```

2. Set production secrets:

```bash
wrangler secret put DISCORD_CLIENT_SECRET
# Paste your Discord Client Secret

wrangler secret put DISCORD_BOT_TOKEN
# Paste your Discord Bot Token

wrangler secret put JWT_SECRET
# Generate with: openssl rand -base64 32

wrangler secret put STRIPE_SECRET_KEY
# Paste your Stripe Secret Key
```

3. Update `wrangler.toml` vars for production:

```toml
[env.production]
vars = {
  FRONTEND_URL = "https://dig.ucf.edu",
  DISCORD_REDIRECT_URI = "https://YOUR_API_WORKER_URL/api/auth/callback"
}
```

4. Deploy:

```bash
# Development
npm install
npm run dev

# Production
npm run deploy
```

5. Note your Worker URL (e.g., `https://dig-api.YOUR_SUBDOMAIN.workers.dev`)

### Stripe Webhook Worker

1. Set up environment variables:

```bash
cd workers/stripe
cp .env.example .dev.vars
# Edit .dev.vars
```

2. Set production secrets:

```bash
wrangler secret put STRIPE_WEBHOOK_SECRET
# Paste your Stripe Webhook Secret

wrangler secret put DISCORD_BOT_TOKEN
# Paste your Discord Bot Token
```

3. Deploy:

```bash
npm install
npm run deploy
```

4. Note your Worker URL and **update it in Stripe webhook settings**

---

## 6. Deploy Frontend

### Set Up Environment

```bash
cd frontend
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_API_URL=https://YOUR_API_WORKER_URL
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
```

### Install Dependencies

```bash
npm install
```

### Test Locally

```bash
npm run dev
# Visit http://localhost:3000
```

### Deploy to Cloudflare Pages

1. Build for Cloudflare Pages:

```bash
npm run pages:build
```

2. Deploy:

```bash
npm run deploy
# Or use: wrangler pages deploy .vercel/output/static
```

3. Alternative: Deploy via Dashboard:
   - Go to Cloudflare Dashboard → Pages
   - Create a new project
   - Connect your Git repository
   - Build settings:
     - Build command: `npm run pages:build`
     - Build output directory: `.vercel/output/static`
   - Add environment variables:
     - `NEXT_PUBLIC_API_URL`: Your API Worker URL
     - `NEXT_PUBLIC_FRONTEND_URL`: Your Pages URL

4. Set up custom domain (optional):
   - Pages → Custom domains → Set up custom domain
   - Add your domain (e.g., `dig.ucf.edu`)

### Update Environment Variables

After deployment, update production environment variables:

**Workers API** - Update `FRONTEND_URL` in wrangler.toml or dashboard
**Frontend** - Update `NEXT_PUBLIC_FRONTEND_URL` to your production URL

---

## 7. Deploy Discord Bot

The Discord bot needs to run continuously. Choose one of these deployment options:

### Option A: VPS/Cloud Server (Recommended)

1. Set up environment:

```bash
cd workers/bot
cp .env.example .env
# Edit .env with your values
```

2. Install dependencies:

```bash
npm install
```

3. Build:

```bash
npm run build
```

4. Run with PM2:

```bash
# Install PM2
npm install -g pm2

# Start bot
pm2 start npm --name "dig-bot" -- start

# Save PM2 configuration
pm2 save

# Set up PM2 to start on boot
pm2 startup
```

### Option B: Railway.app (Free Tier)

1. Create account at [Railway.app](https://railway.app)
2. Create new project → Deploy from GitHub
3. Select your repository
4. Add environment variables from `.env.example`
5. Deploy

### Option C: Docker

```dockerfile
# In workers/bot/Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t dig-bot .
docker run -d --env-file .env dig-bot
```

---

## 8. Testing

### Test API Endpoints

```bash
# Health check
curl https://YOUR_API_WORKER_URL/health

# Get events (public)
curl https://YOUR_API_WORKER_URL/api/events
```

### Test Discord OAuth Flow

1. Visit your frontend URL
2. Click "Login with Discord"
3. Authorize the application
4. Verify you're redirected back and logged in
5. Check that your user was created in the database:

```bash
wrangler d1 execute dig-db --remote --command="SELECT * FROM users"
```

### Test Membership Flow

1. Log in to your account
2. Go to Profile page
3. Click "Subscribe" on one of the plans
4. Complete Stripe checkout (use test card: `4242 4242 4242 4242`)
5. Verify:
   - Redirected back to profile
   - Membership status updated to "Active"
   - Discord role assigned

### Test Discord Bot

In your Discord server:
```
/dig-info
/membership
```

---

## 9. Troubleshooting

### Common Issues

**OAuth Redirect Error**
- Verify redirect URI matches exactly in Discord Developer Portal
- Check DISCORD_REDIRECT_URI environment variable
- Ensure no trailing slashes

**Session Not Persisting**
- Check KV namespace is bound correctly
- Verify CORS settings allow credentials
- Check cookie domain settings

**Stripe Webhook Failing**
- Verify webhook URL in Stripe dashboard
- Check STRIPE_WEBHOOK_SECRET is correct
- Review webhook logs in Stripe dashboard

**Discord Role Not Assigned**
- Verify bot has "Manage Roles" permission
- Ensure bot's role is higher than member role in role hierarchy
- Check DISCORD_GUILD_ID and DISCORD_MEMBER_ROLE_ID

**Database Errors**
- Verify D1 database ID in wrangler.toml
- Check migrations ran successfully
- Review D1 query logs in Cloudflare dashboard

### View Logs

```bash
# API Worker logs
wrangler tail dig-api

# Stripe Worker logs
wrangler tail dig-stripe-webhook

# Bot logs (if using PM2)
pm2 logs dig-bot
```

### Reset Development Environment

```bash
# Clear local KV
wrangler kv:key list --namespace-id=YOUR_KV_ID --local | xargs -I {} wrangler kv:key delete {} --namespace-id=YOUR_KV_ID --local

# Reset local D1
wrangler d1 execute dig-db --local --command="DROP TABLE IF EXISTS users; DROP TABLE IF EXISTS events;"
wrangler d1 execute dig-db --local --file=./database/migrations/0001_initial.sql
```

---

## First Admin Setup

After your first login, promote yourself to admin:

```bash
wrangler d1 execute dig-db --remote --command="UPDATE users SET role = 'Admin', membership_status = 'Active' WHERE discord_id = 'YOUR_DISCORD_ID'"
```

Get your Discord ID by enabling Developer Mode in Discord, then right-clicking your username.

---

## Production Checklist

Before going live:

- [ ] All environment variables set in production
- [ ] Database migrations run in production
- [ ] KV namespace created and bound
- [ ] Discord OAuth redirect URLs include production URL
- [ ] Stripe webhook URL updated to production
- [ ] Frontend environment variables point to production API
- [ ] Custom domains configured (if applicable)
- [ ] Discord bot running continuously
- [ ] First admin account created
- [ ] Test complete user flow (signup → subscribe → role assignment)
- [ ] SSL/HTTPS working on all domains
- [ ] Error monitoring set up (optional but recommended)

---

## Support

For issues or questions:
- Check [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- Check [Discord.js Docs](https://discord.js.org/)
- Review logs using `wrangler tail`
- Open an issue in the repository

---

## Estimated Costs

- **Cloudflare Workers**: Free tier includes 100,000 requests/day
- **Cloudflare Pages**: Free tier includes unlimited requests
- **Cloudflare D1**: Free tier includes 5GB storage, 5M rows read/day
- **Cloudflare KV**: Free tier includes 100,000 reads/day
- **Discord Bot**: Free to run
- **Stripe**: 2.9% + $0.30 per transaction
- **VPS for Bot** (optional): $5-10/month

**Total estimated monthly cost**: $0-10 (mostly free tier, small VPS if needed for bot)

---

## Next Steps

After deployment:
1. Customize event data in the database
2. Update Discord invite links in frontend
3. Update contact email in frontend
4. Add your team as officers in the database
5. Promote your website to UCF students!
6. Monitor usage and scale as needed

Congratulations! Your DIG website is now live! 🚀
