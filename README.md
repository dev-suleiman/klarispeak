# KlariSpeak — Perfect Your Presentation. Practice with AI Coaching.

A full-stack Next.js 14 web application for live presentation practice with real audience feedback and AI coaching.

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: TailwindCSS with custom design tokens
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js v5 (JWT + Google OAuth)
- **Video**: Daily.co embedded SDK
- **Real-time**: Pusher WebSockets
- **AI**: Anthropic Claude API (coaching reports)
- **Email**: Resend
- **Payments**: Stripe (global) + Paystack (Africa)
- **Storage**: Cloudflare R2
- **Deploy**: Vercel + Neon PostgreSQL

## Quick Start

### 1. Clone and install

```bash
git clone <repo>
cd speakup
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Fill in all values. At minimum for local dev you need:

- `DATABASE_URL` — get a free Neon Postgres DB at neon.tech
- `NEXTAUTH_SECRET` — any random 32+ char string
- `NEXTAUTH_URL` — `http://localhost:3000`
- `ANTHROPIC_API_KEY` — from console.anthropic.com

### 3. Set up database

```bash
npm run db:generate    # Generate Prisma client
npm run db:push        # Push schema to database
npm run db:seed        # Seed with sample data
```

### 4. Run development server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Test Accounts (after seeding)

All passwords: `password123`

| Email             | Tier  | Points |
| ----------------- | ----- | ------ |
| alice@speakup.app | Pro   | 120    |
| bob@speakup.app   | Free  | 85     |
| carol@speakup.app | Coach | 200    |
| david@speakup.app | Free  | 60     |
| emma@speakup.app  | Free  | 45     |

## Environment Variables

See `.env.example` for all required variables with descriptions.

### Minimum required for local dev:

```
DATABASE_URL=
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000
ANTHROPIC_API_KEY=
```

### Optional integrations:

- `DAILY_API_KEY` — video calls (Daily.co)
- `PUSHER_*` — real-time updates
- `RESEND_API_KEY` — email
- `STRIPE_*` — payments
- `GOOGLE_CLIENT_ID/SECRET` — Google OAuth

## Features

### Free Tier

- Browse and join live sessions
- Create sessions (costs about 10–44 points depending on length & audience size; earn less per session as audience—shop tops you up)
- Get structured audience feedback
- 1 AI coaching session/month
- Points economy (earn by attending & giving feedback)

### Pro ($5/mo)

- Unlimited AI coaching sessions
- Free session creation
- 50 AI sessions/month (free users get 5)
- Advanced analytics
- Priority placement
- PDF export

## Project Structure

```
src/
├── app/
│   ├── (auth)/           # Login, Register pages
│   ├── api/              # API routes
│   │   ├── auth/         # NextAuth + register
│   │   ├── sessions/     # Session CRUD + join/start/end/feedback
│   │   ├── ai-sessions/  # AI coaching sessions
│   │   ├── users/        # User profile
│   │   └── payments/     # Stripe checkout + webhook
│   ├── sessions/         # Browse, create, detail, room, feedback
│   ├── dashboard/        # Presenter + audience dashboards
│   ├── ai-practice/      # AI coaching hub + report
│   ├── pricing/          # Pricing page
│   ├── settings/         # Account settings
│   └── profile/          # Public profile
├── components/
│   ├── ui/               # Button, Card, Input, Badge, Toast, etc.
│   ├── layout/           # AppLayout, Navbar
│   ├── sessions/         # SessionCard
│   ├── feedback/         # FeedbackForm
│   └── dashboard/        # PointsDisplay, ScoreChart
└── lib/
    ├── auth.ts           # NextAuth config
    ├── db.ts             # Prisma client
    ├── utils.ts          # Shared utilities
    ├── points.ts         # Points economy service
    ├── claude-ai.ts      # AI coaching report generation
    ├── daily.ts          # Daily.co room management
    ├── email.ts          # Resend email service
    └── pusher.ts         # Real-time events
```

## Deployment

### Vercel (recommended)

1. Push to GitHub
2. Import to Vercel
3. Add all environment variables
4. Deploy

### Database

Use [Neon](https://neon.tech) for serverless PostgreSQL. Add connection string to `DATABASE_URL`.

After first deploy, run migrations:

```bash
npx prisma migrate deploy
```

## Payments Setup (Paystack)

Payments use **Paystack** (not Stripe in this codebase).

1. Add `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY` (see `ENV_SETUP.md`).
2. Set `PAYSTACK_PRO_PLAN_CODE` for Pro subscription plan codes from the Paystack dashboard.
3. **Webhook URL (single endpoint):** `https://yourdomain.com/api/payments/webhook`
4. Paystack will send signed events; the app handles `charge.success` (points packs, AI session packs, subscription upgrades) and subscription lifecycle events.

`NEXTAUTH_URL` must match your deployed origin (used for Paystack `callback_url` and auth).

## AI Coaching

The AI coaching report is generated using Claude (`claude-sonnet-4-20250514`) via the Anthropic API. The transcript from the browser's Web Speech API is sent to Claude with a structured prompt that returns JSON with scores, filler word analysis, and personalized coaching notes.

## License

MIT
