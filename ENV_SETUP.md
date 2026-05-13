# Vercel Environment Variables Setup Guide

## Critical Issue

SignIn/SignUp works on localhost but fails in production because environment variables are missing in Vercel.

## Required Environment Variables in Vercel

Add these to Vercel Project Settings → Environment Variables:

### 1. **NEXTAUTH_SECRET** (CRITICAL)

Without this, JWT tokens cannot be signed and sessions fail silently.

```bash
# Generate a random secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set the output value as `NEXTAUTH_SECRET` in Vercel.

### 2. **NEXTAUTH_URL**

The production URL where your app runs.

```
https://www.klarispeak.app
```

### 3. **DATABASE_URL**

Your Neon PostgreSQL connection string.

```
postgresql://[user]:[password]@[host]/[database]?sslmode=require
```

### 4. **GOOGLE_CLIENT_ID** and **GOOGLE_CLIENT_SECRET**

(Only if using Google OAuth)

### 5. **Paystack Keys** (if using payments)

- `PAYSTACK_SECRET_KEY` — **also used to verify webhook signatures** (configure the webhook URL in Paystack to `/api/payments/webhook`)
- `PAYSTACK_PUBLIC_KEY` / `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` (if you add a client-side Paystack script)

## Vercel Configuration Steps

1. Go to your Vercel project
2. Click **Settings** → **Environment Variables**
3. Add each variable above
4. **Important**: Redeploy your app after adding variables
    - Go to **Deployments**
    - Click the latest deployment's menu (...)
    - Select **Redeploy**

## Verify Setup

After redeploying, check if:

1. ✅ Sign-in with correct password redirects to `/ai-practice`
2. ✅ Sign-in with wrong password shows "Invalid email or password"
3. ✅ Sign-up creates account and logs in
4. ✅ Accessing `/dashboard` redirects to `/login` when logged out
5. ✅ Paystack: set `PAYSTACK_PRO_PLAN_CODE` for Pro subscription checkout.
6. **Gemini (optional):** `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey) enables **Surprise me** practice topics. Optional `GEMINI_MODEL` (default `gemini-2.0-flash`; try `gemini-1.5-flash` if the default is unavailable for your key).

## Debug Production Issues

Check Vercel Function Logs:

1. In Vercel dashboard, go to your project
2. Click **Deployments**
3. Click the deployment
4. Click **Function Logs**
5. Look for error messages from the console.error() statements added for debugging

Common errors:

- "NEXTAUTH_SECRET is not set" → Add `NEXTAUTH_SECRET`
- "Invalid email or password" → Credentials are wrong or user doesn't exist
- "Database connection failed" → Check `DATABASE_URL` is correct
- "HMAC signature verification failed" → For webhooks, check webhook secret

5. ✅ Paystack subscriptions: set `PAYSTACK_PRO_PLAN_CODE` and `PAYSTACK_COACH_PLAN_CODE` to match plan codes in your Paystack dashboard (used by `/api/payments/create-checkout`).

## Staff admin dashboard

- **URL:** `/admin` (requires a signed-in user whose database `role` is `ADMIN`).
- **Nav:** an “Admin” item appears in the main nav only for admins.
- **Promote a user in production:** run SQL against your Postgres (e.g. Neon SQL editor):

    ```sql
    UPDATE "User" SET role = 'ADMIN' WHERE email = 'you@yourdomain.com';
    ```

    Then have that user **sign out and sign in again** so the session/JWT picks up `role`.

- **Local seed:** `npm run db:seed` creates `admin@klarispeak.app` with password `password123` and `ADMIN` role.

## Local Development

To test locally with same setup:

1. Create `.env.local`:

    ```
    NEXTAUTH_SECRET=your-secret-here
    NEXTAUTH_URL=http://localhost:3000
    DATABASE_URL=your-neon-connection-string
    ```

2. Restart dev server: `npm run dev`
3. Sign-in should now work consistently
