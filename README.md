# ⚡ OneClick Content

One piece of content. A week of posts. One click.

Paste a blog post URL, a YouTube link, or raw text — OneClick Content generates a full week of platform-ready social media posts (Instagram, LinkedIn, X/Twitter, Facebook, TikTok scripts, Threads) with hashtags, image ideas, and best posting times, powered by Mistral Large.

## Stack

- **Next.js 14 (App Router)** + TypeScript + Tailwind CSS
- **Mistral API** (`mistral-large-latest`) for generation
- **Supabase** for auth (email + magic link + Google) and Postgres
- **Stripe** for subscriptions (Checkout + Customer Portal + webhooks)
- Deploy-ready for **Vercel**

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run the SQL in [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor (creates `users`, `brand_kits`, `projects`, `posts` tables, RLS policies, and a trigger that auto-creates a `users` row on signup).
3. **Auth → Providers**: enable **Email** (disable "Confirm email" for frictionless local testing if you like) and **Google** (add your Google OAuth client ID/secret; add `https://YOUR-PROJECT.supabase.co/auth/v1/callback` as the redirect URI in Google Cloud Console).
4. **Auth → URL Configuration**: set Site URL to `http://localhost:3000` for dev.

### 2. Mistral

Get an API key at [console.mistral.ai](https://console.mistral.ai) and set `MISTRAL_API_KEY`.

### 3. Stripe

1. Create 3 recurring monthly prices: **Creator $15**, **Pro $39**, **Agency $99**. Copy their price IDs into `STRIPE_PRICE_CREATOR/PRO/AGENCY`.
2. Add a webhook endpoint: `https://your-domain/api/stripe/webhook` with events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
3. For local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

### 4. Environment

```bash
cp .env.example .env.local   # fill in all keys
npm install
npm run dev                  # http://localhost:3000
```

## Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Add all env vars from `.env.example` in Project Settings → Environment Variables.
3. Set `NEXT_PUBLIC_APP_URL` to your production URL, update the Supabase Site URL, and point the Stripe webhook at your production domain.

## What to test, step by step

1. **Setup + landing page**: `npm run dev` → landing page renders (hero, 3 features, pricing, FAQ), dark-mode toggle works.
2. **Auth**: sign up with email → lands on `/dashboard`; Google login works; logged-out visits to `/dashboard` redirect to `/login`.
3. **Generator**: paste raw text (or a blog URL / YouTube URL), pick platforms, tone, days → "⚡ OneClick Generate" shows the "Writing Monday..." animation and produces a calendar grid; Copy on a card works.
4. **Projects**: "Save project" → redirects to `/project/[id]`; recent projects list on dashboard; inline edit, favorite, and single-post regenerate persist after reload.
5. **Brand kit**: create a kit on `/brand` (Creator+ plan) and select it in the generator — posts reflect your voice/hashtags; Free plan sees the upgrade prompt.
6. **Billing**: subscribe with Stripe test card `4242 4242 4242 4242` → webhook flips plan in the `users` table; `/billing` shows the portal link, plan, and usage meter; Free plan hits the upgrade modal after 3 generations.

## Plan limits (enforced server-side)

| Plan | Price | Generations/mo | Days | Brand kits | Export |
|---|---|---|---|---|---|
| Free | $0 | 3 | 3 | 0 | — (watermarked) |
| Creator | $15 | 30 | 7 | 1 | — |
| Pro | $39 | unlimited | 7 | 3 | CSV + PDF |
| Agency | $99 | unlimited | 7 | 10 | CSV + PDF |

Limits are enforced in `/api/generate`, `/api/export/[id]`, and the print view — not just the UI. Generation requests are also rate-limited (10/hour per user, in-memory).

## Notes

- The generate endpoint truncates long source text (~12k chars) to fit context and validates Mistral's JSON with **Zod**, retrying once on invalid output.
- Each post is clamped to its platform's character limit (`src/lib/plans.ts`).
- The rate limiter is in-memory; on multi-instance deployments swap `src/lib/rate-limit.ts` for Upstash Redis or similar.
