BEGIN;

SELECT pg_advisory_xact_lock(hashtext('iweti-dashboard:auth-schema'));

DO $$
BEGIN
  IF to_regclass('public.dashboard_users') IS NULL THEN
    CREATE TABLE public.dashboard_users (
      email text PRIMARY KEY,
      password_hash text NOT NULL
    );

    -- Copy existing credentials once, keeping the old schema available for rollback.
    IF to_regclass('public."user"') IS NOT NULL
      AND to_regclass('public.account') IS NOT NULL THEN
      INSERT INTO public.dashboard_users (email, password_hash)
      SELECT lower(trim(u.email)), a.password
      FROM public."user" AS u
      JOIN public.account AS a ON a."userId" = u.id
      WHERE a."providerId" = 'credential' AND a.password IS NOT NULL;
    END IF;
  END IF;
END;
$$;

CREATE TABLE IF NOT EXISTS public.dashboard_sessions (
  token_hash text PRIMARY KEY,
  email text NOT NULL REFERENCES public.dashboard_users(email) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS public.dashboard_login_limits (
  client_key text PRIMARY KEY,
  attempts integer NOT NULL,
  expires_at timestamptz NOT NULL
);

COMMIT;
