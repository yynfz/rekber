ALTER TABLE public.profiles
ADD CONSTRAINT profiles_username_format
CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,30}$');

CREATE OR REPLACE FUNCTION public.prevent_profile_username_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.username IS NOT NULL AND NEW.username IS DISTINCT FROM OLD.username THEN
    RAISE EXCEPTION 'Username cannot be changed once set';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER prevent_profile_username_change
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.prevent_profile_username_change();
