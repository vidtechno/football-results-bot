-- author_profiles -> profiles had two FKs (user_id, reviewed_by), which made
-- PostgREST embeds `author_profiles(profile:profiles(...))` ambiguous (PGRST201).
-- reviewed_by is only an audit column; keep it, drop the FK.
ALTER TABLE public.author_profiles DROP CONSTRAINT IF EXISTS author_profiles_reviewed_by_fkey;
NOTIFY pgrst, 'reload schema';
