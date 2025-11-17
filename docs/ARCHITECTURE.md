# DIG RSO - Architecture Documentation

## Overview

The Digital Innovation Group @ UCF website is a full-stack application built entirely on Cloudflare infrastructure, featuring Discord OAuth2 authentication, Stripe payment integration, and automated Discord role management.

## Technology Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Deployment**: Cloudflare Pages
- **Build Tool**: @cloudflare/next-on-pages

### Backend
- **Runtime**: Cloudflare Workers
- **Language**: TypeScript
- **Database**: Cloudflare D1 (SQLite)
- **Session Storage**: Cloudflare KV
- **API Architecture**: RESTful API

### External Services
- **Authentication**: Discord OAuth2
- **Payments**: Stripe Checkout
- **Bot**: Discord.js v14

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        User's Browser                        │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓
                ┌────────────────┐
                │  Cloudflare    │
                │     Pages      │
                │  (Next.js App) │
                └────────┬───────┘
                         │
         ┌───────────────┼───────────────┐
         ↓               ↓               ↓
    ┌─────────┐   ┌──────────┐   ┌──────────┐
    │   API   │   │  Stripe  │   │ Discord  │
    │ Worker  │   │  Webhook │   │   Bot    │
    │         │   │  Worker  │   │          │
    └────┬────┘   └────┬─────┘   └────┬─────┘
         │             │              │
         ↓             ↓              ↓
    ┌─────────────────────────────────────┐
    │          Cloudflare D1              │
    │        (SQLite Database)            │
    └─────────────────────────────────────┘
         ↑
         │
    ┌────────────────┐
    │ Cloudflare KV  │
    │   (Sessions)   │
    └────────────────┘
```

## Component Details

### 1. Frontend (Cloudflare Pages)

**Purpose**: User interface for the DIG website

**Key Features**:
- Server-side rendering (SSR) with Next.js App Router
- Client-side routing for smooth navigation
- Responsive design with Tailwind CSS
- Authentication state management with React Context
- Protected routes for members-only content

**Pages**:
- `/` - Homepage with mission, features, and upcoming events
- `/events` - Public events listing
- `/contact` - Contact form
- `/members` - Protected members directory
- `/members/[id]` - Member profile detail
- `/login` - Discord OAuth2 login page
- `/profile` - User profile with subscription management
- `/profile/edit` - Profile editing

**State Management**:
- AuthContext: Global authentication state
- Local state: Component-specific state with React hooks
- No external state management library needed

### 2. API Worker (Cloudflare Workers)

**Purpose**: Main backend API for authentication, data, and business logic

**Endpoints**:

**Authentication**:
- `GET /api/auth/login` - Initiates Discord OAuth2 flow
- `GET /api/auth/callback` - OAuth callback handler
- `POST /api/auth/logout` - Destroys session
- `GET /api/auth/me` - Gets current user

**Profile**:
- `GET /api/profile` - Gets current user's full profile
- `PUT /api/profile` - Updates user profile

**Members**:
- `GET /api/members` - Lists all members (requires auth)
- `GET /api/members/:id` - Gets member details (requires auth)

**Events**:
- `GET /api/events` - Lists all events (public)
- `GET /api/events/upcoming` - Gets next 3 upcoming events (public)
- `GET /api/events/:id` - Gets event details (public)

**Contact**:
- `POST /api/contact` - Submits contact form (public)

**Subscription**:
- `POST /api/subscription/create-checkout` - Creates Stripe checkout session
- `GET /api/subscription/status` - Gets subscription status

**Security Features**:
- CORS protection with credentials
- Session-based authentication using KV
- HTTPS-only cookies
- Request validation
- SQL injection protection (parameterized queries)

### 3. Stripe Webhook Worker (Cloudflare Workers)

**Purpose**: Handles Stripe webhook events for subscription management

**Events Handled**:
- `checkout.session.completed` - Initial subscription purchase
- `customer.subscription.created` - New subscription
- `customer.subscription.updated` - Subscription renewal/update
- `customer.subscription.deleted` - Subscription cancelled
- `invoice.payment_failed` - Payment failure

**Workflow**:
1. Receive webhook from Stripe
2. Verify webhook signature for security
3. Process event and update user in D1
4. Call Discord API to add/remove role
5. Return success response to Stripe

**Security**:
- Webhook signature verification using HMAC SHA-256
- Idempotent event handling
- Error logging for failed operations

### 4. Discord Bot (Node.js Application)

**Purpose**: Provides Discord commands and role management UI

**Commands**:
- `/dig-info` - Information about DIG
- `/membership` - Membership benefits and pricing
- `/verify-role` - (Admin) Manually add member role
- `/remove-role` - (Admin) Manually remove member role

**Deployment**:
- Runs as a long-lived process
- Deployed on VPS, Railway.app, or Docker
- Uses Discord.js v14 library
- Slash commands registered with Discord API

**Note**: Primary role management is handled by Stripe webhook worker. Bot provides fallback manual commands.

### 5. Database (Cloudflare D1)

**Schema**:

**users table**:
```sql
- id: INTEGER PRIMARY KEY
- discord_id: TEXT UNIQUE (Discord user ID)
- discord_username: TEXT
- discord_avatar: TEXT (avatar hash)
- email: TEXT NULLABLE
- custom_avatar_url: TEXT NULLABLE
- tagline: TEXT NULLABLE (max 100 chars)
- bio: TEXT NULLABLE (max 500 chars)
- role: TEXT (Member, Officer, Admin)
- membership_status: TEXT (Active, Inactive)
- stripe_customer_id: TEXT UNIQUE NULLABLE
- created_at: DATETIME
```

**events table**:
```sql
- id: INTEGER PRIMARY KEY
- title: TEXT
- description: TEXT
- date: DATETIME
- location: TEXT
- created_at: DATETIME
```

**Indexes**:
- users.discord_id
- users.stripe_customer_id
- users.membership_status
- events.date

### 6. Session Storage (Cloudflare KV)

**Purpose**: Stores user session tokens

**Structure**:
```typescript
Key: Random 32-byte hex string (session token)
Value: JSON {
  user_id: number,
  discord_id: string,
  created_at: timestamp,
  expires_at: timestamp
}
TTL: 30 days
```

**Why KV over JWT**:
- Server-side session invalidation (logout works immediately)
- No token size limits
- Automatic expiration with TTL
- Better security (tokens never leave server)
- Global edge distribution for fast access

## Authentication Flow

### Discord OAuth2 Flow

```
1. User clicks "Login with Discord"
   ↓
2. Frontend redirects to /api/auth/login
   ↓
3. API Worker redirects to Discord OAuth authorize URL
   ↓
4. User authorizes on Discord
   ↓
5. Discord redirects to /api/auth/callback?code=...
   ↓
6. API Worker exchanges code for access token
   ↓
7. API Worker fetches user data from Discord
   ↓
8. API Worker creates/updates user in D1
   ↓
9. API Worker creates session in KV
   ↓
10. API Worker sets session cookie
    ↓
11. Redirects to frontend (profile edit if new user)
```

### Session Validation Flow

```
1. Frontend makes API request with cookie
   ↓
2. API Worker extracts session token from cookie
   ↓
3. API Worker looks up session in KV
   ↓
4. If session exists and not expired:
   - Fetch user from D1 by user_id
   - Process request
   Else:
   - Return 401 Unauthorized
```

## Payment Flow

### Subscription Purchase Flow

```
1. User clicks "Subscribe" on profile page
   ↓
2. Frontend calls /api/subscription/create-checkout
   ↓
3. API Worker creates/retrieves Stripe customer
   ↓
4. API Worker creates Stripe Checkout Session
   ↓
5. Frontend redirects to Stripe Checkout
   ↓
6. User completes payment on Stripe
   ↓
7. Stripe redirects back to /profile?success=true
   ↓
8. Stripe sends webhook to Webhook Worker
   ↓
9. Webhook Worker updates user.membership_status to Active
   ↓
10. Webhook Worker calls Discord API to add role
    ↓
11. User sees Active status on profile page
```

### Subscription Cancellation Flow

```
1. User cancels subscription in Stripe portal
   ↓
2. Stripe sends webhook (subscription.deleted)
   ↓
3. Webhook Worker updates user.membership_status to Inactive
   ↓
4. Webhook Worker calls Discord API to remove role
   ↓
5. User loses Active member status
```

## Security Considerations

### Authentication
- OAuth2 with PKCE-like flow (state parameter)
- Session tokens stored server-side in KV
- HttpOnly, Secure, SameSite=Lax cookies
- 30-day session expiration with automatic cleanup

### API Security
- CORS restricted to frontend domain
- Credentials required for authenticated endpoints
- Input validation on all endpoints
- Parameterized SQL queries (no string concatenation)
- Rate limiting via Cloudflare (configured in dashboard)

### Payment Security
- Stripe handles all payment data (PCI compliant)
- Webhook signature verification
- Customer ID stored in database (not payment methods)
- Server-side session creation only

### Discord Security
- Bot token kept secret (never in frontend)
- Role hierarchy enforced (bot role > member role)
- Admin commands check permissions
- OAuth scopes limited to necessary permissions (identify, email)

## Performance Optimizations

### Frontend
- Static site generation where possible
- Client-side caching of user state
- Lazy loading of images
- Minified and bundled JavaScript
- Cloudflare CDN for global distribution

### Backend
- Edge computing (Cloudflare Workers run globally)
- KV for fast session lookups (no database queries)
- D1 indexes on frequently queried columns
- Efficient SQL queries (only fetch needed columns)
- Connection pooling handled by D1

### Database
- Indexed foreign keys
- Denormalized data where appropriate (Discord username/avatar)
- Prepared statements cached by D1
- Minimal joins (single-table queries where possible)

## Scalability

### Current Limits (Cloudflare Free Tier)
- Workers: 100,000 requests/day
- Pages: Unlimited requests
- D1: 5GB storage, 5M row reads/day
- KV: 100,000 reads/day, 1,000 writes/day

### Scaling Strategy
- Move to Workers Paid ($5/month) for unlimited requests
- D1 scales automatically with paid plan
- KV scales automatically
- Add caching layer if needed (Cloudflare Cache API)
- Database read replicas (D1 feature in beta)

### Horizontal Scaling
- Workers automatically scale to handle traffic
- No server management required
- Global distribution included
- Zero-downtime deployments

## Monitoring and Observability

### Logs
- Workers logs via `wrangler tail`
- Real-time log streaming
- Error tracking in Cloudflare dashboard
- Discord bot logs via PM2 or deployment platform

### Metrics
- Request counts in Cloudflare Analytics
- Error rates per endpoint
- D1 query performance
- KV operation latency

### Alerts (Optional)
- Set up Cloudflare Workers alerts for errors
- Stripe webhook failure alerts
- Discord bot down alerts (via healthcheck)

## Development Workflow

### Local Development
1. Run API Worker: `cd workers/api && npm run dev`
2. Run Frontend: `cd frontend && npm run dev`
3. Use local D1 database: `--local` flag
4. Use `.dev.vars` for environment variables
5. Test Discord OAuth with ngrok/Cloudflare Tunnel

### Deployment
1. Test changes locally
2. Deploy Workers: `npm run deploy` in each worker directory
3. Run database migrations if needed
4. Deploy Frontend: `npm run deploy` in frontend directory
5. Verify deployment with smoke tests

### Git Workflow
- Main branch: Production-ready code
- Feature branches: `feature/feature-name`
- Pull requests required for main
- CI/CD optional (can use Cloudflare Pages Git integration)

## Future Enhancements

### Potential Features
- Email notifications (using Workers + SendGrid/Resend)
- Event RSVP system
- Project showcase page
- Blog/news section
- Admin dashboard for managing users/events
- Analytics dashboard
- Advanced role management (multiple tiers)
- Referral system
- Integration with university systems

### Technical Improvements
- Add unit tests (Vitest)
- E2E tests (Playwright)
- Error monitoring (Sentry)
- Advanced caching strategies
- GraphQL API option
- Websocket notifications
- PWA features (offline support)

## References

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Cloudflare Pages Docs](https://developers.cloudflare.com/pages/)
- [Cloudflare D1 Docs](https://developers.cloudflare.com/d1/)
- [Discord OAuth2 Docs](https://discord.com/developers/docs/topics/oauth2)
- [Stripe API Docs](https://stripe.com/docs/api)
- [Next.js Docs](https://nextjs.org/docs)

---

## Architectural Decisions

### Why Cloudflare Workers over traditional servers?
- **Global edge network**: Runs code close to users worldwide
- **Zero server management**: No DevOps overhead
- **Cost-effective**: Free tier covers small RSOs
- **Instant scaling**: Handles traffic spikes automatically
- **Built-in DDoS protection**: Cloudflare's network security

### Why Next.js over other frameworks?
- **TypeScript first-class support**: Strong typing across codebase
- **App Router**: Modern React patterns with Server Components
- **Static export**: Works perfectly with Cloudflare Pages
- **Great DX**: Fast refresh, built-in routing, easy deployment
- **Large ecosystem**: Many libraries and community support

### Why KV over JWT for sessions?
- **Server-side control**: Can invalidate sessions instantly
- **Security**: Tokens never exposed to client
- **Simplicity**: No need for signing/verification logic
- **Automatic expiration**: KV TTL handles cleanup
- **No size limits**: Can store more session data if needed

### Why D1 over external databases?
- **Integrated**: No external database to manage
- **Cost**: Free tier is generous
- **Performance**: Runs on Cloudflare's edge
- **Simplicity**: SQLite syntax, easy to use
- **Backups**: Automatic point-in-time recovery

### Why separate Stripe webhook worker?
- **Isolation**: Webhook processing separate from API logic
- **Reliability**: Dedicated worker for critical payment updates
- **Security**: Different endpoint reduces attack surface
- **Scaling**: Can be scaled independently if needed
- **Clarity**: Clear separation of concerns

---

Last Updated: 2024-01-17
