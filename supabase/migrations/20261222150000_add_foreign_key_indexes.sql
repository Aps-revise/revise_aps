-- Add indexes for foreign-key columns flagged by Supabase database performance checks.
-- These indexes improve joins and deletes/updates on the referencing tables.
CREATE INDEX IF NOT EXISTS platform_admin_invitations_invited_by_idx
  ON private.platform_admin_invitations (invited_by);

CREATE INDEX IF NOT EXISTS admin_invitations_invited_by_idx
  ON public.admin_invitations (invited_by);

CREATE INDEX IF NOT EXISTS billing_subscriptions_plan_code_idx
  ON public.billing_subscriptions (plan_code);

CREATE INDEX IF NOT EXISTS class_access_codes_created_by_idx
  ON public.class_access_codes (created_by);

CREATE INDEX IF NOT EXISTS organizations_owner_user_id_idx
  ON public.organizations (owner_user_id);

CREATE INDEX IF NOT EXISTS public_platform_admin_invitations_invited_by_idx
  ON public.platform_admin_invitations (invited_by);

CREATE INDEX IF NOT EXISTS student_progress_user_id_idx
  ON public.student_progress (user_id);
