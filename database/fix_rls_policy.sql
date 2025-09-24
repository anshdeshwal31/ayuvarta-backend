-- Migration to fix RLS INSERT policy for users table
-- Run this in your Supabase SQL Editor

-- Add missing INSERT policy for users table
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Verify the policy was created
SELECT schemaname, tablename, policyname, cmd, qual 
FROM pg_policies 
WHERE tablename = 'users' AND schemaname = 'public';