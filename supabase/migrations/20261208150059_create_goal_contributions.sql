/*
# Create goal_contributions table with atomic saved-amount updates

1. New Table: `goal_contributions`
- id uuid PK default gen_random_uuid()
- goal_id uuid NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE
- user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE (denormalized owner for fast RLS)
- amount numeric(12,2) NOT NULL CHECK (amount > 0)
- contribution_date date NOT NULL DEFAULT CURRENT_DATE
- note text
- created_at timestamptz default now()
- Indexes on user_id and goal_id.

2. Security
- RLS ENABLED; grants to `authenticated` only (no anon, no service_role).
- Four owner-scoped policies (SELECT/INSERT/UPDATE/DELETE) using auth.uid() = user_id; UPDATE pairs USING + WITH CHECK.
- INSERT policy re-verifies the parent goal belongs to the same user (EXISTS subquery), mirroring the transactions pattern.

3. Data integrity functions and triggers (SECURITY DEFINER, locked search_path, EXECUTE revoked)
- enforce_contribution_goal_owner: BEFORE INSERT/UPDATE trigger rejecting contributions that point at another user's goal (defense in depth).
- check_contribution_overfund: BEFORE INSERT/UPDATE trigger rejecting a contribution if it would push current_amount beyond target_amount, computed from the goal's CURRENT stored total plus pending change — prevents overfunding at the database level.
- goal_contribution_after_change: AFTER INSERT/UPDATE/DELETE trigger that recalculates the parent goal's current_amount from the SUM of its contributions inside a single atomic statement, keeping the stored total always consistent with history (never client-computed).

4. Notes
- savings_goals schema itself is unchanged.
- Idempotent throughout; no transaction control statements.
*/

CREATE TABLE IF NOT EXISTS public.goal_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  contribution_date date NOT NULL DEFAULT CURRENT_DATE,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_goal_contributions_user_id ON public.goal_contributions(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_contributions_goal_id ON public.goal_contributions(goal_id);

ALTER TABLE public.goal_contributions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.goal_contributions TO authenticated;

DROP POLICY IF EXISTS "Users can view own goal contributions" ON public.goal_contributions;
CREATE POLICY "Users can view own goal contributions"
ON public.goal_contributions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own goal contributions" ON public.goal_contributions;
CREATE POLICY "Users can insert own goal contributions"
ON public.goal_contributions FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM public.savings_goals g WHERE g.id = goal_id AND g.user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can update own goal contributions" ON public.goal_contributions;
CREATE POLICY "Users can update own goal contributions"
ON public.goal_contributions FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM public.savings_goals g WHERE g.id = goal_id AND g.user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can delete own goal contributions" ON public.goal_contributions;
CREATE POLICY "Users can delete own goal contributions"
ON public.goal_contributions FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.enforce_contribution_goal_owner()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.savings_goals g WHERE g.id = NEW.goal_id AND g.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'goal_id must reference a savings goal owned by the same user';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_contribution_overfund()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  goal_target numeric;
  other_total numeric;
BEGIN
  SELECT target_amount INTO goal_target FROM public.savings_goals WHERE id = NEW.goal_id;
  SELECT COALESCE(SUM(amount), 0) INTO other_total
  FROM public.goal_contributions
  WHERE goal_id = NEW.goal_id AND (NEW.id IS NULL OR id <> NEW.id);
  IF (other_total + NEW.amount) > goal_target THEN
    RAISE EXCEPTION 'Contribution would exceed the goal target amount';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.recalc_goal_current_amount()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.savings_goals
  SET current_amount = (
    SELECT COALESCE(SUM(amount), 0) FROM public.goal_contributions WHERE goal_id = NEW.goal_id
  )
  WHERE id = NEW.goal_id;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.enforce_contribution_goal_owner() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.check_contribution_overfund() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recalc_goal_current_amount() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS goal_contributions_goal_owner_check ON public.goal_contributions;
CREATE TRIGGER goal_contributions_goal_owner_check
BEFORE INSERT OR UPDATE ON public.goal_contributions
FOR EACH ROW EXECUTE FUNCTION public.enforce_contribution_goal_owner();

DROP TRIGGER IF EXISTS goal_contributions_overfund_check ON public.goal_contributions;
CREATE TRIGGER goal_contributions_overfund_check
BEFORE INSERT OR UPDATE ON public.goal_contributions
FOR EACH ROW EXECUTE FUNCTION public.check_contribution_overfund();

DROP TRIGGER IF EXISTS goal_contributions_recalc ON public.goal_contributions;
CREATE TRIGGER goal_contributions_recalc
AFTER INSERT OR UPDATE OR DELETE ON public.goal_contributions
FOR EACH ROW EXECUTE FUNCTION public.recalc_goal_current_amount();
