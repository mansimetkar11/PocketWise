/*
# Revoke anon grants on goal_contributions

1. Purpose
- `goal_contributions` was the only app table whose SELECT/INSERT/UPDATE/DELETE
  privileges were still granted to the `anon` role. The app requires sign-in for
  every feature, and its RLS policies are scoped `TO authenticated`, so the anon
  grants are dead surface area (and inconsistent with the other six tables,
  which had anon grants revoked in an earlier migration).

2. Changes
- Revoke ALL privileges on `public.goal_contributions` from `anon`.
- No policies, columns, or rows change; `authenticated` keeps its full grants
  and all owner-scoped RLS policies stay exactly as they are.

3. Security
- Defense in depth: the table becomes unreachable to unauthenticated callers
  at the privilege layer, before RLS is even considered.

4. Notes
- Idempotent: plain REVOKE statements (no-ops if already revoked).
- The service-role/admin connections are unaffected.
*/

REVOKE ALL ON public.goal_contributions FROM anon;
