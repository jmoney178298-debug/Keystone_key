# Javarez (AIU) — owner README

Your personal AI assistant app. Live: www.getaiu.online (Render).
One chat screen: type or speak, watch it work, get the result.
Installable on phones (PWA — "Install app" / Add to Home Screen);
already-opened chats stay readable offline.

## What works today (Feature 1 + already built)
- Chat: streamed replies, saved history, rename/delete chats,
  voice input, copy and regenerate on replies.
- Daily AI limit per plan, checked on the server BEFORE any AI
  provider is called; remaining usage shows in sidebar + composer.
- Already live: free-first model router with fallback, research
  answers with sources, builder (funnels/pages/images/voice),
  memory, affiliates, Stripe hosted checkout (card numbers never
  touch this code). Flat layout so files upload from a phone.
  Public: index.html. Gated: app.html at /app.

## Plans / daily limits (change, then redeploy)
`keystone.ts`: DAILY_LIMIT = { free: 25, basic: 200, pro: 500, proplus: -1,
lifetime: -1 } (-1 unlimited). Unpaid/free: 25/day chat+research only.
$1.99 7-day trial and paid plans: full site per plan (Silver 200/day). Prices live in Stripe;
app reads price IDs from Render env (STRIPE_PRICE_*).

## Providers & keys (owner only)
Keys ONLY in Render → Environment (never code/browser/chat).
Add/rotate there, save, redeploy, live-test one chat — "Connected"
proves nothing. Free stack carries chat when paid credits end.
Spend caps: Admin → Providers — turn any provider on/off and set a
hard monthly cap ($). Cap hit or off = Javarez falls back to free
providers automatically. Dashboard cost is an estimate, not billing.

## Costs
Render Starter always-on $7/month (free sleeps, ~22s cold start).
AI: free tiers first; paid only when you top up.

## Run / test
`npm start` (env warnings print what's missing).
Limit proof: `node tests/feature1-limit.test.mjs`.
Features test: `node tests/features-next.test.mjs`.

## Features 2/4/5/6/8 (Dec 28)
Research answers show Sources + "could not verify" when live search
fails. Builder & Projects: max 2 clarifying questions, preview,
plain-words edits, export, project library. Developer mode chip +
snippet library (💾 on code replies). Memory page: see/edit/delete
notes + Delete my data. Admin dashboard: signups, usage, est. cost,
top requests, waitlist, builds, provider spend/caps/switches.
Suggested prompts are bold teal hooks, mode-aware.
Stores later: PWA first, then wrap;
Apple ~$99/yr, Google Play ~$25 once, 1–7 day review.

## MEO Marketing/SEO Engine
`/meo` page + `POST /api/meo/generate` (signed-in, counts 1/day-quota). Free = teaser preview; trial/paid = full plan + free-router AI polish + Tavily competitor notes (best-effort, template core works with zero credits). No ranking/traffic promises.

## AI Team
`/team` page + `POST /api/team/generate` (signed-in, counts 1/day-quota). 7 original employees: Nova inbox, Blaze social, Scout leads, Sage blog/SEO, Echo phone scripts, Shield legal drafts, Forge website. Free = template preview; trial/paid = free-router AI-polished work. Drafts only, nothing auto-sends; Shield is not a lawyer.

## Funnels
App > Funnels: industry in, lead-capture page out; publish for
/f/your-slug; opt-ins land in leads pool. Lead caps/day:
basic 10, pro 50, proplus/lifetime 200.

- OpenRouter: free Llama model in free chain; paid `~openai/gpt-sol-latest` (~$2/$10 per 1M tokens) runs only in Deep mode / explicit ask_ai, via existing OPENROUTER_API_KEY, capped by OpenRouter provider switch/cap in dashboard. Needs OpenRouter credits.
