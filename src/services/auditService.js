import { supabase } from '../lib/supabaseClient'
import {
  addDemoDepartment,
  addDemoRecommendation,
  editDemoDepartment,
  editDemoRecommendation,
  getDemoDepartments,
  getDemoRecommendationById,
  getDemoRecommendations,
  isDemoModeEnabled,
  removeDemoDepartment,
  removeDemoRecommendation,
} from '../utils/demoStorage.js'

function assertClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.'
    )
  }
}

export async function fetchDepartments() {
  if (isDemoModeEnabled()) {
    return getDemoDepartments()
  }
  assertClient()
  const { data, error } = await supabase
    .from('departments')
    .select('id, name, head_name, created_at')
    .order('name', { ascending: true })

  if (error) throw error
  return data || []
}

export async function createDepartment(payload) {
  if (isDemoModeEnabled()) {
    return addDemoDepartment(payload)
  }
  assertClient()
  const { data, error } = await supabase
    .from('departments')
    .insert([payload])
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateDepartment(id, payload) {
  if (isDemoModeEnabled()) {
    return editDemoDepartment(id, payload)
  }
  assertClient()
  const { data, error } = await supabase
    .from('departments')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteDepartment(id) {
  if (isDemoModeEnabled()) {
    removeDemoDepartment(id)
    return
  }
  assertClient()
  const { error } = await supabase
    .from('departments')
    .delete()
    .eq('id', id)

  if (error) throw error
}

export async function fetchRecommendations() {
  if (isDemoModeEnabled()) {
    return getDemoRecommendations()
  }
  assertClient()
  const { data, error } = await supabase
    .from('recommendations')
    .select(`
      id,
      reference_code,
      title,
      description,
      priority,
      status,
      department_id,
      assigned_person,
      due_date,
      notes,
      created_at,
      updated_at,
      departments (
        id,
        name
      )
    `)
    .order('due_date', { ascending: true })

  if (error) throw error
  return data || []
}

export async function fetchRecommendationById(id) {
  if (isDemoModeEnabled()) {
    return getDemoRecommendationById(id)
  }
  assertClient()
  const { data, error } = await supabase
    .from('recommendations')
    .select(`
      id,
      reference_code,
      title,
      description,
      priority,
      status,
      department_id,
      assigned_person,
      due_date,
      notes,
      created_at,
      updated_at
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export async function createRecommendation(payload) {
  if (isDemoModeEnabled()) {
    return addDemoRecommendation(payload)
  }
  assertClient()
  const { data, error } = await supabase
    .from('recommendations')
    .insert([payload])
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateRecommendation(id, payload) {
  if (isDemoModeEnabled()) {
    return editDemoRecommendation(id, payload)
  }
  assertClient()
  const { data, error } = await supabase
    .from('recommendations')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteRecommendation(id) {
  if (isDemoModeEnabled()) {
    removeDemoRecommendation(id)
    return
  }
  assertClient()
  const { error } = await supabase
    .from('recommendations')
    .delete()
    .eq('id', id)

  if (error) throw error
}
