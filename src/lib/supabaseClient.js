import { createClient } from '@supabase/supabase-js'

function normalizeSupabaseUrl(rawUrl) {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    return parsed.origin
  } catch {
    return trimmed.replace(/\/+(rest|auth)\/v1\/?$/i, '').replace(/\/+$/, '')
  }
}

const projectUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL)
const publishableKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim()

export const isSupabaseConfigured = Boolean(projectUrl && publishableKey)

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase credentials are not set yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.'
  )
}

export const supabase = isSupabaseConfigured
  ? createClient(projectUrl, publishableKey)
  : null
