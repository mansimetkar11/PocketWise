/*
# Create profiles table with automatic new-user provisioning

1. New Tables
- `profiles`
  - id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE — same id as the auth user
  - full_name text
  - email text
  - currency text NOT NULL DEFAULT 'INR'
  - monthly_income numeric(12,2) NOT NULL DEFAULT 0
  - created_at / updated_at timestamptz default now()

2. Functions and Triggers
- public.handle_new_user(): SECURITY DEFINER trigger function on auth.users AFTER INSERT.
  For each new signup it, idempotently (skips if already present):
    a. Inserts the user's profile (full name from signup metadata, email, currency 'INR').
    b. Seeds default expense categories: Food, Groceries, Transport, Shopping, Bills, Education, Healthcare, Entertainment, Other.
    c. Seeds default income categories: Salary, Freelance, Business, Investment, Other.
    d. Creates one default Cash account (opening balance 0, currency INR, is_default).
  All defaults belong exclusively to the new user (user_id = NEW.id).
- Trigger on_auth_user_created on auth.users.
- profiles_set_updated_at trigger stamps updated_at via public.set_updated_at() (created in the previous migration).

3. Security
- RLS ENABLED on profiles; GRANT SELECT, INSERT, UPDATE to `authenticated` only (no anon, no DELETE — deletion follows the auth user cascade).
- Owner-scoped policies: SELECT USING auth.uid() = id; INSERT WITH CHECK auth.uid() = id; UPDATE USING + WITH CHECK auth.uid() = id.
- handle_new_user is SECURITY DEFINER with a locked search_path, owned by postgres; EXECUTE revoked from PUBLIC/anon/authenticated so it can only run via the auth trigger.

4. Backfill
- One-time DO block provisions profiles + defaults for any users existing before this migration, using ON CONFLICT DO NOTHING / NOT EXISTS guards so it is safe to re-run and never duplicates.

5. Notes
- Depends on the previous migration (categories, accounts, set_updated_at).
- No transaction control statements.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  currency text NOT NULL DEFAULT 'INR',
  monthly_income numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, currency)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''), NEW.email, 'INR')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.categories (user_id, name, type, is_default)
  SELECT NEW.id, c.name, 'expense', true
  FROM (VALUES ('Food'),('Groceries'),('Transport'),('Shopping'),('Bills'),('Education'),('Healthcare'),('Entertainment'),('Other')) AS c(name)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.categories WHERE user_id = NEW.id AND type = 'expense' AND name = c.name
  );

  INSERT INTO public.categories (user_id, name, type, is_default)
  SELECT NEW.id, c.name, 'income', true
  FROM (VALUES ('Salary'),('Freelance'),('Business'),('Investment'),('Other')) AS c(name)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.categories WHERE user_id = NEW.id AND type = 'income' AND name = c.name
  );

  INSERT INTO public.accounts (user_id, name, account_type, opening_balance, currency, is_default)
  SELECT NEW.id, 'Cash', 'cash', 0, 'INR', true
  WHERE NOT EXISTS (
    SELECT 1 FROM public.accounts WHERE user_id = NEW.id AND name = 'Cash' AND account_type = 'cash'
  );

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Backfill for users that signed up before this migration
DO $$
DECLARE
  u record;
BEGIN
  FOR u IN SELECT id, COALESCE(raw_user_meta_data ->> 'full_name', '') AS full_name, email FROM auth.users
  LOOP
    INSERT INTO public.profiles (id, full_name, email, currency)
    VALUES (u.id, u.full_name, u.email, 'INR')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.categories (user_id, name, type, is_default)
    SELECT u.id, c.name, 'expense', true
    FROM (VALUES ('Food'),('Groceries'),('Transport'),('Shopping'),('Bills'),('Education'),('Healthcare'),('Entertainment'),('Other')) AS c(name)
    WHERE NOT EXISTS (
      SELECT 1 FROM public.categories WHERE user_id = u.id AND type = 'expense' AND name = c.name
    );

    INSERT INTO public.categories (user_id, name, type, is_default)
    SELECT u.id, c.name, 'income', true
    FROM (VALUES ('Salary'),('Freelance'),('Business'),('Investment'),('Other')) AS c(name)
    WHERE NOT EXISTS (
      SELECT 1 FROM public.categories WHERE user_id = u.id AND type = 'income' AND name = c.name
    );

    INSERT INTO public.accounts (user_id, name, account_type, opening_balance, currency, is_default)
    SELECT u.id, 'Cash', 'cash', 0, 'INR', true
    WHERE NOT EXISTS (
      SELECT 1 FROM public.accounts WHERE user_id = u.id AND name = 'Cash' AND account_type = 'cash'
    );
  END LOOP;
END;
$$;
