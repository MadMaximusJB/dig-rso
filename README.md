# Digital Innovation Group (DIG) @ UCF

A modern, full-stack website for the Digital Innovation Group RSO at UCF, built entirely on Cloudflare infrastructure.

## Architecture

- **Frontend**: Next.js 14 (App Router) deployed on Cloudflare Pages
- **Backend**: Cloudflare Workers
- **Database**: Cloudflare D1 (SQLite)
- **Session Storage**: Cloudflare KV
- **Authentication**: Discord OAuth2
- **Payments**: Stripe Checkout
- **Discord Bot**: TypeScript bot for role management

## Features

- Discord-based authentication
- Member management with roles (Member, Officer, Admin)
- Stripe subscription integration (semester/yearly plans)
- Automatic Discord role assignment based on membership status
- Public pages (Home, Events, Contact)
- Protected pages (Members, Profile Edit)
- Responsive, modern UI

## Project Structure

```
dig-rso/
├── frontend/           # Next.js application
├── workers/           # Cloudflare Workers
│   ├── api/          # Main API worker
│   ├── stripe/       # Stripe webhook handler
│   └── bot/          # Discord bot
├── database/         # D1 migrations
├── shared/           # Shared TypeScript types
└── docs/            # Additional documentation
```

## Quick Start

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete setup and deployment instructions.

## Environment Variables

See `.env.example` files in each directory for required configuration.

## License

MIT
