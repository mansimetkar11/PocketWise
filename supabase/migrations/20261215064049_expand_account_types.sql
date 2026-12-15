/*
# Add 'savings' and 'credit_card' account types

1. Purpose
- Sprint 7 Accounts Management needs five account types: Cash, Bank Account,
  Savings Account, Credit Card, Other. The accounts table currently restricts
  account_type to ('cash','bank','wallet','other') via a CHECK constraint.

2. Changes
- `accounts`: drop the old CHECK constraint and add a new one extending the
  allowed values to ('cash','bank','wallet','other','savings','credit_card').
- No rows are modified; existing account types remain valid.
- No RLS, policy, or grant changes (none needed for a CHECK constraint).

3. Data safety
- Non-destructive: only the constraint definition changes, all existing rows
  and their types are preserved.

4. Notes
- Idempotent: uses a DO block that checks pg_constraint before altering.
- The frontend maps these values to labels; legacy 'wallet' remains supported
  and is displayed as an existing type.
*/

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'accounts_account_type_check'
      AND conrelid = 'public.accounts'::regclass
  ) THEN
    ALTER TABLE public.accounts DROP CONSTRAINT accounts_account_type_check;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'accounts_account_type_check'
      AND conrelid = 'public.accounts'::regclass
  ) THEN
    ALTER TABLE public.accounts
      ADD CONSTRAINT accounts_account_type_check
      CHECK (account_type IN ('cash','bank','wallet','other','savings','credit_card'));
  END IF;
END;
$$;
