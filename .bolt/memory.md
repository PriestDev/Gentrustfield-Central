# Project memory

## Product intent & audience

- Gentrustfield Central: AI-powered CRM + property operations system for Gentrustfield Properties (real estate), built in Next.js.
- Integrates customer records, communications (WhatsApp, phone, notes, follow-ups), and workflows (reminders, appointments).
- Core entities: customers, properties, enquiries, reminders, appointments, follow-ups.
- Includes a demo/seed data mode with a "Reset Demo Data" action (confirmation dialog), suggesting it's demonstrated to internal staff or stakeholders.
- Routes so far: dashboard (`app/page.tsx`), customers hub (`app/hub/page.tsx`), plus a webhook route and an AI proxy route (API).

## Brand personality & voice

- Professional operations tooling tone; UI copy references concrete workflows (e.g. "Enquiry unanswered for 6 days", "Call Musa Danjuma with Peace Valley 24-month plan").
- Nigerian real-estate context implied (customer names, instalment/24-month payment plans, "cheapest estate" enquiries).

## Visual design & UX direction

- Stack per template conventions: Tailwind CSS, shadcn/ui components, lucide-react icons.
- Communication channel icons mapped from type: WhatsApp → MessageCircle, Telephone → Phone, Note → StickyNote, Follow-up → BellRing, Reminder → BellRing, Appointment → CalendarDays.
- Button variants include a custom `xs` size added to shadcn button variants.
- Formatting helpers centralized in `lib/` (e.g. WhatsApp timestamp formatter).
- Dashboard emphasizes actionable items: unanswered enquiries, overdue reminders.

## Decisions, constraints & rationale

- Seed data lives in `lib/seed-data.ts`; shared state via `lib/store.tsx` (client context) consumed by pages.
- Object keys with hyphens (e.g. `Follow-up`) must be quoted — past build failure cause.
- Netlify deployment via `netlify.toml` with `@netlify/plugin-nextjs`; build command `npx next build`. Plugin was outdated (5.15.1 vs 5.16.11) — not yet upgraded.
- Production build verified passing after fixes; typecheck clean.
- Recent build fixes: missing `))` in seed-data closing, hub import path corrected (was nonexistent `@/lib/format`), quoted hyphenated object key in dashboard.

## Open questions & assumptions

- Assumption: AI proxy route handles assistant/AI features — implementation details not yet confirmed.
- Netlify plugin upgrade pending; may cause future warnings.
- Persistence strategy unclear (seed data suggests in-memory/demo state; no database observed yet).
- Authentication/roles not yet observed in the codebase.