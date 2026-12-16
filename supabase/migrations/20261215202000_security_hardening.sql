-- FD ON FIRE security hardening (applied to the connected project on 2026-12-15)
-- Revoke anonymous execution of privileged helpers and obsolete RPCs.
REVOKE EXECUTE ON FUNCTION public.fd_is_chief(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.fd_is_member(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_chief_access(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_department_member(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.create_department_with_chief_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_department_with_chief_code(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.redeem_department_chief_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_department_chief_code(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.create_department(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon;

-- Let authenticated department members see profiles only for people in their own department.
CREATE OR REPLACE FUNCTION public.fd_can_view_profile(_profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.department_members viewer
    JOIN public.department_members target
      ON target.department_id = viewer.department_id
    WHERE viewer.user_id = (SELECT auth.uid())
      AND target.user_id = _profile_id
  );
$$;

REVOKE ALL ON FUNCTION public.fd_can_view_profile(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fd_can_view_profile(uuid) TO authenticated;

DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users read own or department profiles" ON public.profiles;
CREATE POLICY "Users read own or department profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = (SELECT auth.uid())
  OR (SELECT public.fd_can_view_profile(id))
);

-- The frontend uses Supabase Auth and does not require anonymous SQL table access.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;

-- Automatically create a public profile for each new Auth user.
CREATE OR REPLACE FUNCTION public.fd_handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name'), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fd_handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS fd_on_auth_user_created ON auth.users;
CREATE TRIGGER fd_on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.fd_handle_new_user();

INSERT INTO public.profiles (id, full_name)
SELECT u.id, NULLIF(BTRIM(u.raw_user_meta_data ->> 'full_name'), '')
FROM auth.users u
ON CONFLICT (id) DO NOTHING;
