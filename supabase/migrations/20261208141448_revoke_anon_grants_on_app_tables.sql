/*
# Revoke anon role grants on app tables

1. Security changes
- The Supabase project's default privileges had granted SELECT/INSERT/UPDATE/DELETE on public tables to the anon role. No anon policies exist, so RLS already denies every anon row access — but the least-privilege posture is to revoke the grants entirely so anonymous requests fail at the privilege layer too.
- Revokes all privileges on the six app tables from anon. authenticated grants and all policies are unchanged.

2. Notes
- Idempotent (REVOKE is a no-op if nothing is granted).
*/

REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.accounts FROM anon;
REVOKE ALL ON public.categories FROM anon;
REVOKE ALL ON public.transactions FROM anon;
REVOKE ALL ON public.budgets FROM anon;
REVOKE ALL ON public.savings_goals FROM anon;
