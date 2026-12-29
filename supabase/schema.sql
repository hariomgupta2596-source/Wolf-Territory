-- Wolf Territory — Supabase Cloud Save Schema & Strict RLS
-- Run this in your Supabase Dashboard -> SQL Editor (or via supabase db push).

CREATE TABLE IF NOT EXISTS public.wolf_saves (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  wolf_name TEXT NOT NULL DEFAULT 'Wolfie',
  breed_id TEXT NOT NULL DEFAULT 'frost',
  level INTEGER NOT NULL DEFAULT 1,
  cp INTEGER NOT NULL DEFAULT 285,
  save_data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Expose table cleanly to authenticated users and enable strict Row-Level Security
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wolf_saves TO authenticated;

ALTER TABLE public.wolf_saves ENABLE ROW LEVEL SECURITY;

-- Players can only read their own cloud save row
CREATE POLICY "wolf_saves_select_own"
  ON public.wolf_saves
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Players can only insert their own cloud save row
CREATE POLICY "wolf_saves_insert_own"
  ON public.wolf_saves
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Players can only update their own row (with both USING and WITH CHECK per Supabase RLS best practices)
CREATE POLICY "wolf_saves_update_own"
  ON public.wolf_saves
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Players can delete their own save if they reset their account
CREATE POLICY "wolf_saves_delete_own"
  ON public.wolf_saves
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
