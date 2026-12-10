# Gentrustfield Central

AI-powered customer relationship and property operations workspace for **Gentrustfield Properties** — a demonstration application built with Next.js (App Router), TypeScript, Tailwind CSS and shadcn/ui.

> **Note:** This app runs on realistic **fictional demonstration data** (Nigerian property business scenario). No real Gentrustfield customer records are used, and no messages are transmitted through live WhatsApp, telephony or email accounts. Everything is clearly labelled **Demo Mode** inside the app.

## Features

### Page 1 — AI Command Centre (`/`)
- Dynamic key metrics: total customers, new enquiries (7d), pending follow-ups, calls scheduled, unanswered WhatsApp chats.
- **AI Assistant** panel: daily operational briefing, important enquiries, suggested next actions, follow-up drafting.
- Unified **recent activity** feed (website enquiries, WhatsApp, calls, notes, reminders, appointments) linking to customer profiles.
- **Upcoming schedule** agenda — create, complete, cancel and snooze appointments/reminders.
- **Smart reminders**: automatic detection of unanswered enquiries, overdue follow-ups, missed calls/voicemails and unread chats.
- **Quick actions**: Add customer, Log call, Create reminder, Add enquiry — all via modals.
- **Try Demo Workflow** button: runs the full end-to-end enquiry demo (matching → timeline → summary → reminder → draft → suggested call slot).

### Page 2 — Customer & Communications Hub (`/hub`)
- Customer database with search, category/status/staff filters, sorting, add/edit and delete-with-confirmation.
- Detailed customer profile panel: contact details, enquiry history, WhatsApp conversations, call records, follow-up schedule, internal notes.
- Chronological **communication timeline** with channel indicators.
- WhatsApp tab with incoming/outgoing messages, timestamps, unread indicators, **simulated incoming messages** and replies (Demo Mode).
- AI-generated **customer summary** and **recommended next action**, regenerated on demand.

### AI implementation
- Modular AI service layer: client calls the server-side proxy at `app/api/ai/route.ts`, which uses a configured provider when available (OpenAI or Anthropic via env vars) and keeps API keys **server-side only**.
- When no provider is configured (the default), a contextual **mock AI engine** (`lib/ai-engine.ts`) generates drafts, summaries, briefings, next actions and call agendas from each customer's actual data — all AI features work without paid API access.

### Webhook
`POST /api/webhooks/website-enquiry` accepts `{ name, phone, email?, message, propertyId? }`, validates input server-side and returns a structured JSON success/error response. The in-app enquiry modal can optionally route payloads through this webhook before running client-side customer matching (the prototype persists data in browser local storage, so server webhook submissions do not write to it — the frontend simulator applies the same matching workflow locally).

## Data & persistence
- Demonstration data is seeded in memory and persisted to browser **localStorage** (survives refresh).
- **Reset Demo Data** restores the original dataset. The reset control lives in the Customer & Comms Hub toolbar area of the profile panel actions — or use it from the hub header menu.
- Phone/email normalization and customer matching avoid duplicate records (`lib/matching.ts`).

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Environment variables (all optional)

| Variable | Purpose |
|---|---|
| `OPENAI_API_KEY` | Enables live AI generation through the server proxy (optional). |
| `OPENAI_MODEL` | Override the OpenAI model (default `gpt-4o-mini`). |
| `ANTHROPIC_API_KEY` | Alternative AI provider, used if no OpenAI key is set. |
| `ANTHROPIC_MODEL` | Override the Anthropic model. |

Without any of these, the app uses the built-in mock AI engine. **Never commit `.env` — it is gitignored.**

## Architecture

```
app/
  page.tsx                        # AI Command Centre
  hub/page.tsx                    # Customer & Communications Hub
  api/ai/route.ts                 # Server-side AI proxy (keys stay here)
  api/webhooks/website-enquiry/   # Test website-enquiry webhook
components/
  app-shell.tsx                   # Sidebar, integration status, demo workflow button
  modals.tsx                      # All modal forms (customer, call, enquiry, reminder, appointment, draft)
lib/
  types.ts                        # Domain models
  seed-data.ts                    # Fictional Nigerian demonstration dataset
  store.tsx                       # Central data store + localStorage persistence
  matching.ts                     # Phone/email normalization + customer matching
  ai-engine.ts                    # Contextual mock AI generation
  ai-service.ts                   # Client AI service (proxy first, mock fallback)
```

The store is deliberately modular: swapping localStorage for a real database (e.g. Supabase) or connecting the WhatsApp Business API / telephony providers means replacing the persistence and channel layers without touching the UI.

## Deployment

The project builds with `npm run build` and runs fully serverless (no filesystem writes, no background processes) — compatible with Vercel or Netlify. No environment variables are required.

## Security notes
- No secrets are committed; API keys are read only in a server route.
- The webhook validates and sanitizes input before processing.
- All demo data is fictional.
