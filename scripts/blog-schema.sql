BEGIN;

SELECT pg_advisory_xact_lock(hashtext('iweti-dashboard:blog-schema'));

DO $migration$
BEGIN
  IF to_regclass('public.dashboard_blog_posts') IS NOT NULL THEN
    IF to_regclass('public.nexus_blog_posts') IS NOT NULL THEN
      RAISE EXCEPTION 'As tabelas dashboard_blog_posts e nexus_blog_posts coexistem. Reconcilie os dados antes da migração.';
    END IF;
    ALTER TABLE public.dashboard_blog_posts RENAME TO nexus_blog_posts;
  END IF;
END;
$migration$;

CREATE TABLE IF NOT EXISTS public.nexus_blog_posts (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 100),
  draft jsonb NOT NULL,
  version uuid NOT NULL DEFAULT gen_random_uuid(),
  published jsonb,
  published_version uuid,
  publication_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((published IS NULL) = (published_version IS NULL))
);

ALTER TABLE public.nexus_blog_posts
  ADD COLUMN IF NOT EXISTS archived_at timestamptz
  CHECK (archived_at IS NULL OR published IS NULL);

COMMIT;
