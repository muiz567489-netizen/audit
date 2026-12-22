import { useEffect, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HardDrive,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'

const RATE_LIMIT_COOLDOWN_SECONDS = 60

function isValidEmailAddress(rawEmail) {
  const normalized = (rawEmail || '').trim().toLowerCase()
  if (!normalized || normalized.length > 254 || /\s/.test(normalized)) {
    return false
  }

  const parts = normalized.split('@')
  if (parts.length !== 2) return false

  const [localPart, domain] = parts
  if (
    !localPart ||
    localPart.length > 64 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..')
  ) {
    return false
  }

  if (
    !domain ||
    domain.length > 253 ||
    domain.startsWith('.') ||
    domain.endsWith('.') ||
    domain.includes('..') ||
    !domain.includes('.')
  ) {
    return false
  }

  const domainLabels = domain.split('.')
  if (
    domainLabels.some(
      (label) => !label || label.startsWith('-') || label.endsWith('-')
    )
  ) {
    return false
  }

  const tld = domainLabels[domainLabels.length - 1]
  return /^[a-z]{2,}$/.test(tld)
}

export function LoginPage() {
  const {
    isAuthenticated,
    loading,
    isSupabaseConfigured,
    signIn,
    signUp,
    enterDemoMode,
  } = useAuth()

  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [rateLimitCooldown, setRateLimitCooldown] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const submittingRef = useRef(false)

  useEffect(() => {
    if (rateLimitCooldown <= 0) return

    const timer = window.setInterval(() => {
      setRateLimitCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [rateLimitCooldown])

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />
  }

  function switchMode(nextMode) {
    setMode(nextMode)
    setErrorMessage('')
    setSuccessMessage('')
    setFieldErrors({})
    setPassword('')
    setConfirmPassword('')
  }

  function clearFieldError(field) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  function validateLoginForm(normalizedEmail) {
    const errors = {}
    if (!normalizedEmail) {
      errors.email = 'Email address is required.'
    } else if (!isValidEmailAddress(normalizedEmail)) {
      errors.email = 'Please enter a valid email address.'
    }
    if (!password) {
      errors.password = 'Password is required.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  function validateSignUpForm(normalizedEmail) {
    const errors = {}
    if (fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }
    if (!normalizedEmail) {
      errors.email = 'Email address is required.'
    } else if (!isValidEmailAddress(normalizedEmail)) {
      errors.email = 'Please enter a valid email address.'
    }
    if (!password) {
      errors.password = 'Password is required.'
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.'
    }
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.'
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (submittingRef.current) return
    if (mode === 'signup' && rateLimitCooldown > 0) return

    setErrorMessage('')
    setSuccessMessage('')

    const normalizedEmail = email.trim().toLowerCase()
    if (normalizedEmail !== email) {
      setEmail(normalizedEmail)
    }

    if (mode === 'login') {
      if (!validateLoginForm(normalizedEmail)) return

      submittingRef.current = true
      setSubmitting(true)
      try {
        await signIn(normalizedEmail, password)
      } catch (err) {
        setErrorMessage(err?.message || 'Invalid login credentials.')
      } finally {
        submittingRef.current = false
        setSubmitting(false)
      }
      return
    }

    if (!validateSignUpForm(normalizedEmail)) return

    submittingRef.current = true
    setSubmitting(true)
    try {
      const result = await signUp({
        fullName: fullName.trim(),
        email: normalizedEmail,
        password,
      })

      if (result.emailVerificationStillRequired) {
        setErrorMessage(
          `Account created for ${normalizedEmail}, but Supabase still has "Confirm email" enabled in the Dashboard. Disable "Confirm email" under Authentication → Providers → Email to allow immediate login without email verification.`
        )
        return
      }

      setMode('login')
      setPassword('')
      setConfirmPassword('')
      setFieldErrors({})
      setSuccessMessage(
        `Account created successfully for ${normalizedEmail}. You can now sign in immediately.`
      )
    } catch (err) {
      if (err?.isRateLimit || err?.status === 429) {
        setRateLimitCooldown(RATE_LIMIT_COOLDOWN_SECONDS)
      }
      setErrorMessage(err?.message || 'Unable to create account.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const isSignUp = mode === 'signup'
  const isRateLimitedInSignUp = isSignUp && rateLimitCooldown > 0

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="h-1.5 bg-[#0F2744]" />

        <div className="px-6 pt-7 pb-5 border-b border-slate-100 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#0F2744] text-white text-xs font-bold tracking-widest">
            ARTS
          </div>
          <h1 className="mt-3 text-lg font-semibold tracking-tight text-slate-900">
            Audit Recommendation Tracking System
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {isSignUp
              ? 'Create a new account to access the audit portal'
              : 'Sign in with your university audit credentials'}
          </p>
        </div>

        <div className="p-6 sm:p-7">
          {/* Mode Tabs */}
          <div
            className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1 border border-slate-200/80"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isSignUp}
              onClick={() => switchMode('login')}
              className={`h-9 rounded-md text-sm font-medium transition-colors ${
                !isSignUp
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignUp}
              onClick={() => switchMode('signup')}
              className={`h-9 rounded-md text-sm font-medium transition-colors ${
                isSignUp
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 flex items-start gap-2.5">
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5 text-amber-600"
                strokeWidth={1.75}
              />
              <div className="min-w-0">
                <p className="font-semibold">Supabase credentials missing</p>
                <p className="mt-0.5">
                  Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to{' '}
                  <code className="font-mono">.env.local</code> for Online Mode,
                  or use Offline Demo Mode below.
                </p>
              </div>
            </div>
          )}

          {successMessage && (
            <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 flex items-start gap-2.5">
              <CheckCircle2
                className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600"
                strokeWidth={1.75}
              />
              <span className="break-words min-w-0">{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 flex items-start gap-2.5">
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5"
                strokeWidth={1.75}
              />
              <div className="min-w-0 space-y-1">
                <p className="break-words">{errorMessage}</p>
                {isRateLimitedInSignUp && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-red-800">
                    <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span>
                      Please wait {rateLimitCooldown}s before trying registration
                      again.
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {isSignUp && (
              <div>
                <label
                  htmlFor="full-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    strokeWidth={1.75}
                  />
                  <input
                    id="full-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value)
                      clearFieldError('fullName')
                    }}
                    placeholder="e.g. Ayesha Malik"
                    className={`w-full h-10 pl-9 pr-3 rounded-lg border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 ${
                      fieldErrors.fullName
                        ? 'border-red-400 bg-red-50/30'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.fullName}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Email Address {isSignUp && <span className="text-red-500">*</span>}
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    clearFieldError('email')
                  }}
                  placeholder={isSignUp ? 'name@gmail.com' : 'auditor@university.edu'}
                  className={`w-full h-10 pl-9 pr-3 rounded-lg border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 ${
                    fieldErrors.email
                      ? 'border-red-400 bg-red-50/30'
                      : 'border-slate-300'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Password {isSignUp && <span className="text-red-500">*</span>}
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <input
                  id="password"
                  type="password"
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    clearFieldError('password')
                  }}
                  placeholder={
                    isSignUp ? 'Minimum 6 characters' : 'Enter your password'
                  }
                  className={`w-full h-10 pl-9 pr-3 rounded-lg border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 ${
                    fieldErrors.password
                      ? 'border-red-400 bg-red-50/30'
                      : 'border-slate-300'
                  }`}
                />
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {isSignUp && (
              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    strokeWidth={1.75}
                  />
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value)
                      clearFieldError('confirmPassword')
                    }}
                    placeholder="Re-enter your password"
                    className={`w-full h-10 pl-9 pr-3 rounded-lg border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 ${
                      fieldErrors.confirmPassword
                        ? 'border-red-400 bg-red-50/30'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured || isRateLimitedInSignUp}
              className="w-full h-10 px-4 rounded-lg bg-[#0F2744] hover:bg-[#17365D] text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting
                ? isSignUp
                  ? 'Creating account...'
                  : 'Signing in...'
                : isRateLimitedInSignUp
                  ? `Wait ${rateLimitCooldown}s before retrying`
                  : isSignUp
                    ? 'Create Account'
                    : 'Sign In'}
            </button>
          </form>

          <div className="mt-4 text-center text-xs text-slate-600">
            {isSignUp ? (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-medium text-blue-700 hover:text-blue-900 hover:underline"
              >
                Already have an account? Back to Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-medium text-blue-700 hover:text-blue-900 hover:underline"
              >
                Need an account? Create one
              </button>
            )}
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              or
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={enterDemoMode}
              className="w-full h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <HardDrive
                className="w-4 h-4 text-blue-700 shrink-0"
                strokeWidth={1.75}
              />
              <span>Enter Offline Demo Mode</span>
            </button>
            <p className="text-[11px] text-center text-slate-500">
              Runs locally in your browser with sample data — does not modify Supabase.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck
              className="w-3.5 h-3.5 text-blue-700 shrink-0"
              strokeWidth={1.75}
            />
            <span>Secured by Supabase Authentication</span>
          </div>
        </div>
      </div>
    </div>
  )
}
