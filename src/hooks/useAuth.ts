import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { adminLogin, adminLogout, isAdmin } from '@/lib/auth'

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const check = async (s: Session | null) => {
      const ok = s ? await isAdmin() : false
      if (!active) return
      setSession(ok ? s : null)
      setLoading(false)
    }

    supabase.auth.getSession().then(({ data }) => check(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      // Defer: calling Supabase inside this callback can deadlock the client.
      setTimeout(() => check(s), 0)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const login = async (email: string, password: string) => {
    const result = await adminLogin(email, password)
    setSession(result)
    return result
  }

  const logout = async () => {
    await adminLogout()
    setSession(null)
  }

  return { user: session?.user ?? null, loading, isAuthenticated: !!session, login, logout }
}
