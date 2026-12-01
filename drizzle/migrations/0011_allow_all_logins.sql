CREATE OR REPLACE FUNCTION public.before_user_created_maasmond(event jsonb)
 RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO 'public'
AS $function$ BEGIN RETURN '{}'::jsonb; END; $function$;

CREATE OR REPLACE FUNCTION public.bootstrap_my_role()
 RETURNS app_role LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _uid uuid := auth.uid(); _email text; _confirmed timestamptz; _existing public.app_role; _rol public.app_role;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Niet ingelogd'; END IF;
  SELECT role INTO _existing FROM public.user_roles WHERE user_id = _uid LIMIT 1;
  IF _existing IS NOT NULL THEN RETURN _existing; END IF;
  SELECT lower(trim(email)), email_confirmed_at INTO _email, _confirmed FROM auth.users WHERE id = _uid;
  IF _confirmed IS NOT NULL AND coalesce(_email,'') <> '' THEN
    _rol := public.rol_voor_email(_email);
    INSERT INTO public.user_roles (user_id, role) VALUES (_uid, _rol) ON CONFLICT (user_id, role) DO NOTHING;
    RETURN _rol;
  END IF;
  RETURN NULL;
END; $function$;

CREATE OR REPLACE FUNCTION public.grant_maasmond_role()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND coalesce(trim(NEW.email),'') <> ''
     AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = NEW.id) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, public.rol_voor_email(NEW.email)) ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END; $function$;