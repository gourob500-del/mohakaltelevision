CREATE TABLE public.facebook_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facebook_user_id text NOT NULL UNIQUE,
  name text NOT NULL,
  access_token text NOT NULL,
  token_expires_at timestamptz,
  connected_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.facebook_accounts TO service_role;
REVOKE ALL ON public.facebook_accounts FROM PUBLIC, anon, authenticated;
ALTER TABLE public.facebook_accounts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.facebook_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id text NOT NULL UNIQUE,
  account_id uuid NOT NULL REFERENCES public.facebook_accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text,
  access_token text NOT NULL,
  auto_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.facebook_pages TO service_role;
REVOKE ALL ON public.facebook_pages FROM PUBLIC, anon, authenticated;
ALTER TABLE public.facebook_pages ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.facebook_oauth_states (
  state text PRIMARY KEY,
  admin_user_id uuid NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.facebook_oauth_states TO service_role;
REVOKE ALL ON public.facebook_oauth_states FROM PUBLIC, anon, authenticated;
ALTER TABLE public.facebook_oauth_states ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.facebook_posts
  ADD COLUMN page_id text,
  ADD COLUMN page_name text,
  ADD COLUMN attempt_count integer NOT NULL DEFAULT 0,
  ADD COLUMN source text NOT NULL DEFAULT 'LEGACY',
  ADD COLUMN image_path text,
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.facebook_posts
  ADD CONSTRAINT facebook_posts_news_page_unique UNIQUE (news_id, page_id);
COMMENT ON TABLE public.facebook_settings IS 'DEPRECATED: legacy single-page configuration retained for compatibility; new connections use facebook_accounts and facebook_pages.';