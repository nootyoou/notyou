import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

// Login goes through Supabase Auth so every request carries a signed JWT.
// Write access is enforced by RLS (public.is_admin()), not by this file —
// the checks here only decide what the UI shows.

export async function isAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin')
  return !error && data === true
}

export async function adminLogin(email: string, password: string): Promise<Session> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.session) throw error ?? new Error('Login failed')

  if (!(await isAdmin())) {
    await supabase.auth.signOut()
    throw new Error('This account is not an admin')
  }
  return data.session
}

export async function adminLogout() {
  await supabase.auth.signOut()
}
