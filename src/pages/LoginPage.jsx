import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  AlertCircle,
  ClipboardCheck,
  HardDrive,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'

export function LoginPage() {
  const {
    isAuthenticated,
    loading,
    isSupabaseConfigured,
    signIn,
    enterDemoMode,
  } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email and password.')
      return
    }

    setSubmitting(true)
    try {
      await signIn(email.trim(), password)
    } catch (err) {
      setErrorMessage(err?.message || 'Invalid login credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="bg-[#0F2744] px-6 py-7 text-white text-center border-b border-blue-950">
          <div className="w-11 h-11 rounded-xl bg-blue-800/70 border border-sky-400/25 flex items-center justify-center mx-auto text-sky-200">
            <ClipboardCheck className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-widest text-sky-300">
            University Information Systems Audit
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-white">
            Audit Recommendation Tracking System
          </h1>
          <p className="mt-1.5 text-xs text-slate-300">
            Sign in with your Auditor / Administrator account
          </p>
        </div>

        <div className="p-6 sm:p-8">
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

          {errorMessage && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 flex items-start gap-2.5">
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5"
                strokeWidth={1.75}
              />
              <span className="break-words min-w-0">{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Email Address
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
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="auditor@university.edu"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              className="w-full h-10 px-4 rounded-lg bg-[#0F2744] hover:bg-blue-900 text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Signing in...' : 'Sign In (Online Mode)'}
            </button>
          </form>

          {/* Offline Demo Mode Entry */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              or
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={enterDemoMode}
              className="w-full h-10 px-4 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <HardDrive className="w-4 h-4 text-blue-800 shrink-0" strokeWidth={1.75} />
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
            <span>Protected by Supabase Authentication</span>
          </div>
        </div>
      </div>
    </div>
  )
}
