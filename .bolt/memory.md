# Project memory

## Product intent & audience

- **PocketWise** — premium personal finance management app ("Your Money. Your Control.") for consumers wanting polished money control; must feel like a fintech product, not a template.
- Sprints complete: 1 (auth screens, splash, landing, onboarding wizard), 2 (Supabase auth + secure DB foundation, RLS), 3 (transaction CRUD, real dashboard data), and 4–6 implied intermediate sprints (sidebar, Transactions page, Budgets, Savings Goals, Reports exist as established pages).
- Sprint 7 (complete): Accounts Management page + Transactions search/filters/sorting/pagination. Do not start Sprint 8 yet.

## Brand personality & voice

- Premium, elegant, minimal, professional; confident and empowering.
- Avoid generic/AI-template look, overcrowded screens, decorative fluff.

## Visual design & UX direction

- Palette: Deep Navy `#102A43`, Primary Blue `#2563EB`, Sky Blue `#60A5FA`, bg `#F5F8FC`, white, Success Green `#16A34A`. INR (₹) currency throughout.
- Light + dark themes; theme toggle everywhere, persisted, respects system preference.
- Subtle gradients, soft shadows, rounded cards, generous spacing, clean typography. Framer Motion animations respecting `prefers-reduced-motion`.
- Modals: slide up on mobile, centered on desktop; inline validation; busy states on destructive actions with confirmation dialogs.
- Transactions page patterns: live search (description/notes/category), filter bar with active-filter count badge + "Clear all filters", quick date buttons (Current/Previous month), type badges, income "+₹…" / expense "-₹…", pagination at 25/page.
- Empty states: distinct "no data yet" (with CTA) vs "no filter matches" (with reset action).
- Accounts page: per-account cards (name, type badge, balance, creation date, linked transaction count) + total-balance card; details panel; CRUD via shared modal pattern.
- Avoid: purple schemes, heavy glassmorphism, excessive gradients.

## Decisions, constraints & rationale

- Stack: Vite + React + TypeScript, Tailwind, React Router, Framer Motion, lucide-react; no extra UI/icon packages. `@/` alias → `src/`; structure: `components/{common,auth,onboarding,dashboard,layout,…}`, `pages/`, `services/`, `lib/`, `hooks/`, `context/`, `types/`, `utils/`.
- Supabase client at `src/lib/supabase.ts` via `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; only anon key in frontend. Routes: `/`, `/login`, `/signup`, `/forgot-password`, `/onboarding`, `/dashboard` (protected), plus Accounts and other feature pages in sidebar.
- **Database:** tables `accounts`, `categories`, `transactions`, `budgets`, `savings_goals`, `profiles`; RLS enabled on all, owner-scoped policies, cross-user FK enforcement triggers; signup trigger provisions profile + categories + default Cash account. All writes via services using authenticated session; `user_id` set server-side, never client-supplied.
- **Sprint 7 migration (only schema change):** widened accounts type check constraint from cash/bank/wallet/other to include savings and credit card types. Existing rows, RLS policies unchanged.
- **Account balances:** always calculated live (opening balance + income − expenses from transactions); no stored calculated balances, so edit/delete reflect immediately and no double-counting.
- Summary logic: month-start–end filtering for monthly totals; total balance = opening balances + net; no transfer concept.
- Quality bar: typecheck, lint, build pass (5 pre-existing style warnings tolerated); responsive mobile preserved; accessible labels; reusable components; never break existing pages when adding features.

## Open questions & assumptions

- Sprint 7 UI not yet verified via live session (assistant can't see Preview panel); user asked to click through Accounts and Transactions pages.
- Password reset emails use Supabase's default sender until a custom template is set up.
- Google sign-in still UI-only.
- Onboarding data persistence still local (not in DB).
- Likely next (Sprint 8+, awaiting user request): recurring transactions, advanced analytics, further polish.