-- Alleen Maasmond-e-mailadressen (en tyas@msoftware.nl) mogen inloggen.
-- schilder@maasmond.nl is het vaste testaccount en krijgt de rol schilder (medewerker).

CREATE OR REPLACE FUNCTION public.mag_inloggen(_email text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT lower(trim(coalesce(_email, ''))) LIKE '%_@maasmond.nl'
      OR lower(trim(coalesce(_email, ''))) = 'tyas@msoftware.nl'
$$;
REVOKE EXECUTE ON FUNCTION public.mag_inloggen(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mag_inloggen(text) TO authenticated, supabase_auth_admin;

-- Aanmelden van een nieuw account: alleen toegestane adressen
CREATE OR REPLACE FUNCTION public.before_user_created_maasmond(event jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO 'public' AS $function$
DECLARE _email text := lower(trim(coalesce(event->'user'->>'email', event->'user'->'user_metadata'->>'email', event->'claims'->>'email', event->'user_metadata'->>'email', event->>'email', '')));
BEGIN
  IF NOT public.mag_inloggen(_email) THEN
    RETURN jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'Gebruik je Maasmond e-mailadres om in te loggen.'));
  END IF;
  RETURN '{}'::jsonb;
END; $function$;
REVOKE EXECUTE ON FUNCTION public.before_user_created_maasmond(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.before_user_created_maasmond(jsonb) TO supabase_auth_admin;

-- Welke rol krijgt een nieuw account?
--  * schilder@maasmond.nl (testaccount) → schilder
--  * staat als medewerker (geen projectleider) bij Medewerkers → schilder
--  * anders → planner
CREATE OR REPLACE FUNCTION public.rol_voor_email(_email text)
RETURNS public.app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN lower(trim(_email)) = 'schilder@maasmond.nl' THEN 'medewerker'::public.app_role
    WHEN EXISTS (
      SELECT 1 FROM public.employees e
      WHERE lower(trim(e.data->>'email')) = lower(trim(_email))
        AND coalesce(e.data->>'functie', '') <> 'Projectleider'
    ) THEN 'medewerker'::public.app_role
    ELSE 'planner'::public.app_role END
$$;
REVOKE EXECUTE ON FUNCTION public.rol_voor_email(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.bootstrap_my_role()
RETURNS public.app_role LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE _uid uuid := auth.uid(); _email text; _confirmed timestamptz; _existing public.app_role; _rol public.app_role;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Niet ingelogd'; END IF;
  SELECT role INTO _existing FROM public.user_roles WHERE user_id = _uid LIMIT 1;
  IF _existing IS NOT NULL THEN RETURN _existing; END IF;
  SELECT lower(trim(email)), email_confirmed_at INTO _email, _confirmed FROM auth.users WHERE id = _uid;
  IF _confirmed IS NOT NULL AND public.mag_inloggen(_email) THEN
    _rol := public.rol_voor_email(_email);
    INSERT INTO public.user_roles (user_id, role) VALUES (_uid, _rol) ON CONFLICT (user_id, role) DO NOTHING;
    RETURN _rol;
  END IF;
  RETURN NULL;
END; $function$;
REVOKE EXECUTE ON FUNCTION public.bootstrap_my_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bootstrap_my_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.grant_maasmond_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL
     AND public.mag_inloggen(NEW.email)
     AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = NEW.id) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, public.rol_voor_email(NEW.email)) ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END; $function$;

-- Opruimen: accounts zonder Maasmond-adres die sinds de openzetting een rol kregen, verliezen die (beheerders blijven staan).
DELETE FROM public.user_roles r
USING auth.users u
WHERE u.id = r.user_id AND NOT public.mag_inloggen(u.email) AND r.role <> 'beheerder';

-- Bestaat het testaccount al (als planner)? Dan wordt het schilder.
DELETE FROM public.user_roles r
USING auth.users u
WHERE u.id = r.user_id AND lower(trim(u.email)) = 'schilder@maasmond.nl' AND r.role <> 'medewerker';
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'medewerker'::public.app_role FROM auth.users u
WHERE lower(trim(u.email)) = 'schilder@maasmond.nl' AND u.email_confirmed_at IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;
