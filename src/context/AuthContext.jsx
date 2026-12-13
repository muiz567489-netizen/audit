import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import {
  isDemoModeEnabled,
  resetDemoStorage,
  setDemoModeEnabled,
} from '../utils/demoStorage'
import { AuthContext } from './useAuth'

const DEMO_USER = {
  id: 'demo-auditor',
  email: 'demo.auditor@university.edu',
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [isDemoMode, setIsDemoMode] = useState(() => isDemoModeEnabled())
  const [demoRevision, setDemoRevision] = useState(0)
  const [loading, setLoading] = useState(
    () => isSupabaseConfigured && !isDemoModeEnabled()
  )

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return
    }

    let isMounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (isMounted) {
        setSession(data.session ?? null)
        setLoading(false)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null)
      setLoading(false)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  async function signIn(email, password) {
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.'
      )
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error

    setDemoModeEnabled(false)
    setIsDemoMode(false)
    setSession(data.session ?? null)
    return data
  }

  function enterDemoMode() {
    setDemoModeEnabled(true)
    setIsDemoMode(true)
    setLoading(false)
  }

  function resetDemoData() {
    resetDemoStorage()
    setDemoRevision((prev) => prev + 1)
  }

  async function signOut() {
    if (isDemoMode) {
      setDemoModeEnabled(false)
      setIsDemoMode(false)
    }
    if (supabase && session) {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    }
  }

  const value = {
    session: isDemoMode ? null : session,
    user: isDemoMode ? DEMO_USER : (session?.user ?? null),
    loading,
    isAuthenticated: isDemoMode || Boolean(session?.user),
    isSupabaseConfigured,
    isDemoMode,
    demoRevision,
    signIn,
    enterDemoMode,
    resetDemoData,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
