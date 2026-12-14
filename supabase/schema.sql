CREATE TABLE IF NOT EXISTS public.archetype_workspaces (
  owner uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  lab jsonb NOT NULL
);
ALTER TABLE public.archetype_workspaces ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Each user owns their workspace"
  ON public.archetype_workspaces FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = owner)
  WITH CHECK ((SELECT auth.uid()) = owner);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.archetype_workspaces TO authenticated;
REVOKE ALL ON public.archetype_workspaces FROM anon;
