/*
# Prevent duplicate budgets per category and month

1. Schema changes
- Adds a UNIQUE index on budgets(user_id, category_id, month) so the same user can never create two budgets for the same expense category in the same month. The database now rejects duplicates even if a client bug or race condition tries to create them.

2. Security
- No policy or grant changes; existing owner-scoped RLS remains as-is.

3. Notes
- Safe to re-run (IF NOT EXISTS). The table is new this sprint cycle and holds no duplicate rows.
*/

CREATE UNIQUE INDEX IF NOT EXISTS budgets_user_category_month_unique
ON public.budgets (user_id, category_id, month);
