CREATE OR REPLACE FUNCTION public.rol_voor_email(_email text)
 RETURNS app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ SELECT 'planner'::public.app_role $function$;