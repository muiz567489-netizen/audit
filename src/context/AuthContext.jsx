import { useEffect, useRef, useState } from 'react'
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
  user_metadata: {
    full_name: 'Demo Auditor',
    role: 'user',
  },
}

function createAuthError(error, fallbackMessage) {
  const code = (error?.code || '').toLowerCase()
  const status = error?.status
  const raw = error?.message || ''
  const lower = raw.toLowerCase()

  const isRateLimit =
    status === 429 ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    lower.includes('rate limit')

  let message = raw || fallbackMessage

  if (isRateLimit) {
    message =
      "Supabase's built-in email service has reached its sending limit. Please wait before trying again, sign in with an existing account, or use Offline Demo Mode."
  } else if (code === 'email_address_not_authorized') {
    message =
      'This email address is not authorized by the project email configuration. Please use a valid permitted email address.'
  } else if (
    code === 'email_address_invalid' ||
    lower.includes('invalid email') ||
    (lower.includes('email address') && lower.includes('invalid')) ||
    lower.includes('unable to validate email address')
  ) {
    message =
      'Please enter a valid email address (for example, name@gmail.com).'
  } else if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    lower.includes('user already registered')
  ) {
    message =
      'An account with this email address already exists. Please sign in instead.'
  } else if (
    code === 'email_not_confirmed' ||
    lower.includes('email not confirmed')
  ) {
    message =
      'This account has not been confirmed yet in Supabase. Disable "Confirm email" in Supabase Authentication settings or verify the email first.'
  } else if (
    code === 'invalid_credentials' ||
    lower.includes('invalid login credentials')
  ) {
    message =
      'Invalid email or password. Please check your credentials and try again.'
  } else if (code === 'weak_password') {
    message =
      raw || 'Password does not meet security requirements (minimum 6 characters).'
  } else if (code === 'signup_disabled') {
    message =
      'New user registration is currently disabled in Supabase Authentication settings.'
  }

  const mapped = new Error(message)
  mapped.code = error?.code
  mapped.status = status
  mapped.isRateLimit = isRateLimit
  return mapped
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [isDemoMode, setIsDemoMode] = useState(() => isDemoModeEnabled())
  const [demoRevision, setDemoRevision] = useState(0)
  const [loading, setLoading] = useState(
    () => isSupabaseConfigured && !isDemoModeEnabled()
  )
  const suppressAuthStateRef = useRef(false)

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
      if (suppressAuthStateRef.current) return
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

    const normalizedEmail = email.trim().toLowerCase()
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    })
    if (error) {
      throw createAuthError(error, 'Invalid login credentials.')
    }

    setDemoModeEnabled(false)
    setIsDemoMode(false)
    setSession(data.session ?? null)
    return data
  }

  async function signUp({ fullName, email, password }) {
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.'
      )
    }

    const trimmedName = fullName.trim()
    const normalizedEmail = email.trim().toLowerCase()

    // Prevent auto-login flash so user sees registration success and can log in immediately
    suppressAuthStateRef.current = true
    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            role: 'user',
          },
        },
      })

      if (error) {
        throw createAuthError(error, 'Unable to create account.')
      }

      if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        throw new Error(
          'An account with this email address already exists. Please sign in instead.'
        )
      }

      const emailVerificationStillRequired = Boolean(data?.user && !data?.session)

      if (data?.session) {
        await supabase.auth.signOut({ scope: 'local' })
      }

      return {
        user: data?.user ?? null,
        emailVerificationStillRequired,
      }
    } finally {
      suppressAuthStateRef.current = false
    }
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
    signUp,
    enterDemoMode,
    resetDemoData,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
