BEGIN;

SELECT pg_advisory_xact_lock(hashtext('iweti-dashboard:blog-schema'));

CREATE TABLE IF NOT EXISTS public.dashboard_blog_posts (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 100),
  draft jsonb NOT NULL,
  version uuid NOT NULL DEFAULT gen_random_uuid(),
  published jsonb,
  published_version uuid,
  publication_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((published IS NULL) = (published_version IS NULL))
);

COMMIT;
