-- Révise APS — hardening of school-code redemption and public student sign-in.
-- Applied to the Supabase project on 2026-12-21.

CREATE OR REPLACE FUNCTION public.redeem_class_code_by_code(p_code text, p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_org_id uuid;
  v_code_id uuid;
  v_seat_limit integer;
  v_student_count integer;
  v_existing_role text;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'user_required';
  END IF;
  IF p_code IS NULL OR length(trim(p_code)) < 6 OR length(trim(p_code)) > 80 THEN
    RAISE EXCEPTION 'invalid_code';
  END IF;

  -- Lock a valid code, but do not consume its usage yet. Existing students
  -- need to be able to sign in again even when max_uses has been reached.
  SELECT c.id, c.organization_id
    INTO v_code_id, v_org_id
  FROM public.class_access_codes AS c
  JOIN public.organizations AS o ON o.id = c.organization_id
  WHERE c.code_hash = encode(extensions.digest(trim(p_code), 'sha256'), 'hex')
    AND c.active = true
    AND (c.expires_at IS NULL OR c.expires_at > now())
    AND o.organization_type = 'training_center'
    AND o.status = 'active'
  ORDER BY c.created_at DESC
  LIMIT 1
  FOR UPDATE OF c;

  IF v_org_id IS NULL THEN
    RAISE EXCEPTION 'invalid_or_expired_code';
  END IF;

  SELECT m.member_role
    INTO v_existing_role
  FROM public.organization_memberships AS m
  WHERE m.organization_id = v_org_id
    AND m.user_id = p_user_id;

  IF FOUND THEN
    -- Re-login is idempotent and never consumes another code use or seat.
    RETURN v_org_id;
  END IF;

  -- Serialize new enrollments for this school, including enrollments made
  -- with different active codes, so the seat limit cannot be exceeded.
  PERFORM 1
  FROM public.organizations AS o
  WHERE o.id = v_org_id
    AND o.status = 'active'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invalid_or_expired_code';
  END IF;

  SELECT s.seat_limit
    INTO v_seat_limit
  FROM public.billing_subscriptions AS s
  WHERE s.organization_id = v_org_id
    AND s.status IN ('active', 'trialing')
    AND (s.current_period_end IS NULL OR s.current_period_end > now())
  ORDER BY s.current_period_end DESC NULLS FIRST
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'subscription_required';
  END IF;

  SELECT count(*)::integer
    INTO v_student_count
  FROM public.organization_memberships
  WHERE organization_id = v_org_id
    AND member_role = 'student';

  IF v_seat_limit IS NOT NULL AND v_student_count >= v_seat_limit THEN
    RAISE EXCEPTION 'seat_limit_reached';
  END IF;

  -- Consume one use only for a new successful enrollment.
  UPDATE public.class_access_codes
  SET uses_count = uses_count + 1
  WHERE id = v_code_id
    AND (max_uses IS NULL OR uses_count < max_uses)
  RETURNING id INTO v_code_id;

  IF v_code_id IS NULL THEN
    RAISE EXCEPTION 'invalid_or_expired_code';
  END IF;

  INSERT INTO public.organization_memberships(organization_id, user_id, member_role)
  VALUES (v_org_id, p_user_id, 'student')
  ON CONFLICT (organization_id, user_id) DO NOTHING;

  RETURN v_org_id;
END;
$function$;

CREATE TABLE IF NOT EXISTS public.student_signup_rate_limits (
  key_hash text PRIMARY KEY CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.student_signup_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.student_signup_rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.student_signup_rate_limits TO service_role;
CREATE INDEX IF NOT EXISTS student_signup_rate_limits_updated_at_idx
  ON public.student_signup_rate_limits(updated_at);

CREATE OR REPLACE FUNCTION public.consume_student_signup_attempt(
  p_key_hash text,
  p_window_seconds integer,
  p_limit integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_attempts integer;
  v_expired boolean;
BEGIN
  IF p_key_hash IS NULL OR p_key_hash !~ '^[0-9a-f]{64}$'
     OR p_window_seconds IS NULL OR p_window_seconds < 60 OR p_window_seconds > 86400
     OR p_limit IS NULL OR p_limit < 1 OR p_limit > 1000 THEN
    RAISE EXCEPTION 'invalid_rate_limit_parameters';
  END IF;

  INSERT INTO public.student_signup_rate_limits AS rl
    (key_hash, window_started_at, attempts, updated_at)
  VALUES
    (p_key_hash, now(), 1, now())
  ON CONFLICT (key_hash) DO UPDATE
    SET window_started_at = CASE
          WHEN rl.window_started_at <= now() - make_interval(secs => p_window_seconds)
          THEN now() ELSE rl.window_started_at END,
        attempts = CASE
          WHEN rl.window_started_at <= now() - make_interval(secs => p_window_seconds)
          THEN 1 ELSE rl.attempts + 1 END,
        updated_at = now()
  RETURNING attempts INTO v_attempts;

  RETURN v_attempts <= p_limit;
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_student_signup_attempt(text, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_student_signup_attempt(text, integer, integer)
  TO service_role;
