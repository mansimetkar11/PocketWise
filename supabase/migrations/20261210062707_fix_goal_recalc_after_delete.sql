/*
# Fix goal saved-amount recalculation trigger (DELETE bug)

1. Purpose
- The `recalc_goal_current_amount` function referenced `NEW.goal_id` to learn
  which goal to recalculate. On AFTER DELETE triggers `NEW` is NULL, so
  deleting a goal contribution did not recalculate the goal's saved amount.

2. Changes
- Replace `recalc_goal_current_amount()` to use `COALESCE(NEW.goal_id, OLD.goal_id)`,
  which works for INSERT, UPDATE and DELETE.
- Triggers are recreated with the same names; no table or column changes.

3. Security
- Function stays SECURITY DEFINER, search_path pinned, EXECUTE revoked from
  PUBLIC/anon/authenticated (trigger-only function).

4. Notes
- Idempotent: CREATE OR REPLACE + DROP/CREATE triggers.
*/

CREATE OR REPLACE FUNCTION public.recalc_goal_current_amount()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_goal_id uuid := COALESCE(NEW.goal_id, OLD.goal_id);
  v_total numeric(12,2);
BEGIN
  IF v_goal_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(SUM(amount), 0)
  INTO v_total
  FROM public.goal_contributions
  WHERE goal_id = v_goal_id;

  UPDATE public.savings_goals
  SET current_amount = v_total
  WHERE id = v_goal_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS goal_contributions_recalc ON public.goal_contributions;
CREATE TRIGGER goal_contributions_recalc
AFTER INSERT OR UPDATE OR DELETE ON public.goal_contributions
FOR EACH ROW EXECUTE FUNCTION public.recalc_goal_current_amount();
