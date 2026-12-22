import { getTodayDateString } from './recommendationHelpers.js'

const DEMO_MODE_KEY = 'arts_demo_mode'
const DEMO_DEPARTMENTS_KEY = 'arts_demo_departments'
const DEMO_RECOMMENDATIONS_KEY = 'arts_demo_recommendations'

function getStorage() {
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage
  }
  return null
}

function generateId() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function getRelativeDateString(offsetDays) {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function createSeedData() {
  const nowIso = new Date().toISOString()

  const departments = [
    {
      id: 'demo-dept-finance',
      name: 'Finance & Accounts',
      head_name: 'Dr. Sarah Khan',
      created_at: nowIso,
    },
    {
      id: 'demo-dept-it',
      name: 'IT & Systems',
      head_name: 'Mr. Ali Raza',
      created_at: nowIso,
    },
    {
      id: 'demo-dept-hr',
      name: 'Human Resources',
      head_name: 'Ms. Nadia Ahmed',
      created_at: nowIso,
    },
    {
      id: 'demo-dept-registrar',
      name: 'Academic Registrar',
      head_name: 'Prof. Tariq Mahmood',
      created_at: nowIso,
    },
  ]

  const recommendations = [
    {
      id: 'demo-rec-1',
      reference_code: 'AUD-2026-001',
      title: 'Enforce Multi-Factor Authentication on ERP Admin Portals',
      description:
        'Require MFA for all privileged IT and Finance staff accessing student fee and payroll administration consoles.',
      priority: 'High',
      status: 'In Progress',
      department_id: 'demo-dept-it',
      assigned_person: 'Mr. Ali Raza',
      due_date: getRelativeDateString(10),
      notes: 'MFA rollout completed for IT admins; Finance onboarding scheduled.',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-rec-2',
      reference_code: 'AUD-2026-002',
      title: 'Monthly Bank Reconciliation Sign-off Within 10 Working Days',
      description:
        'Establish documented dual sign-off for all university operating bank account reconciliations.',
      priority: 'High',
      status: 'Pending',
      department_id: 'demo-dept-finance',
      assigned_person: 'Ms. Ayesha Malik',
      due_date: getRelativeDateString(-7),
      notes: 'Awaiting revised reconciliation checklist approval from Treasurer.',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-rec-3',
      reference_code: 'AUD-2026-003',
      title: 'Automate Offboarding IT Access Revocation Checklist',
      description:
        'Integrate HR exit clearance notifications with IT directory de-provisioning within 24 hours of separation.',
      priority: 'Medium',
      status: 'Completed',
      department_id: 'demo-dept-hr',
      assigned_person: 'Ms. Nadia Ahmed',
      due_date: getRelativeDateString(-12),
      notes: 'Workflow deployed and verified across 4 recent staff separations.',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-rec-4',
      reference_code: 'AUD-2026-004',
      title: 'Quarterly Backup Restore Verification Drill',
      description:
        'Perform and log quarterly test restores from encrypted off-site backups for Student Information System.',
      priority: 'High',
      status: 'In Progress',
      department_id: 'demo-dept-it',
      assigned_person: 'Mr. Usman Farooq',
      due_date: getRelativeDateString(-3),
      notes: 'Database snapshot verified; final restore sign-off pending.',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-rec-5',
      reference_code: 'AUD-2026-005',
      title: 'Audit Trail Logging for Grade & Transcript Amendments',
      description:
        'Ensure every post-publication grade change records user ID, timestamp, and Dean approval reference.',
      priority: 'Medium',
      status: 'Pending',
      department_id: 'demo-dept-registrar',
      assigned_person: 'Prof. Tariq Mahmood',
      due_date: getRelativeDateString(21),
      notes: 'Change specification shared with Examination Systems unit.',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-rec-6',
      reference_code: 'AUD-2026-006',
      title: 'Annual Vendor Master File Duplicate Review',
      description:
        'Review vendor bank details and tax IDs quarterly to eliminate duplicate or inactive supplier accounts.',
      priority: 'Low',
      status: 'Completed',
      department_id: 'demo-dept-finance',
      assigned_person: 'Dr. Sarah Khan',
      due_date: getTodayDateString(),
      notes: 'Inactive vendors archived and validation rule enabled.',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ]

  return { departments, recommendations }
}

function readJsonArray(key) {
  const storage = getStorage()
  if (!storage) return null
  const raw = storage.getItem(key)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function writeJsonArray(key, value) {
  const storage = getStorage()
  if (!storage) return
  storage.setItem(key, JSON.stringify(value))
}

export function isDemoModeEnabled() {
  const storage = getStorage()
  return storage?.getItem(DEMO_MODE_KEY) === 'true'
}

export function setDemoModeEnabled(enabled) {
  const storage = getStorage()
  if (!storage) return
  if (enabled) {
    storage.setItem(DEMO_MODE_KEY, 'true')
    ensureDemoDataInitialized()
  } else {
    storage.removeItem(DEMO_MODE_KEY)
  }
}

export function ensureDemoDataInitialized() {
  const existingDepts = readJsonArray(DEMO_DEPARTMENTS_KEY)
  const existingRecs = readJsonArray(DEMO_RECOMMENDATIONS_KEY)

  if (!existingDepts || !existingRecs) {
    const seed = createSeedData()
    if (!existingDepts) writeJsonArray(DEMO_DEPARTMENTS_KEY, seed.departments)
    if (!existingRecs) writeJsonArray(DEMO_RECOMMENDATIONS_KEY, seed.recommendations)
  }
}

export function resetDemoStorage() {
  const seed = createSeedData()
  writeJsonArray(DEMO_DEPARTMENTS_KEY, seed.departments)
  writeJsonArray(DEMO_RECOMMENDATIONS_KEY, seed.recommendations)
}

export function getDemoDepartments() {
  ensureDemoDataInitialized()
  const departments = readJsonArray(DEMO_DEPARTMENTS_KEY) || []
  return [...departments].sort((a, b) => a.name.localeCompare(b.name))
}

export function addDemoDepartment(payload) {
  ensureDemoDataInitialized()
  const departments = readJsonArray(DEMO_DEPARTMENTS_KEY) || []
  const trimmedName = (payload?.name || '').trim()

  const duplicate = departments.some(
    (dept) => dept.name.toLowerCase() === trimmedName.toLowerCase()
  )
  if (duplicate) {
    throw new Error(`Department "${trimmedName}" already exists.`)
  }

  const created = {
    id: generateId(),
    name: trimmedName,
    head_name: payload?.head_name || null,
    created_at: new Date().toISOString(),
  }

  writeJsonArray(DEMO_DEPARTMENTS_KEY, [...departments, created])
  return created
}

export function editDemoDepartment(id, payload) {
  ensureDemoDataInitialized()
  const departments = readJsonArray(DEMO_DEPARTMENTS_KEY) || []
  const index = departments.findIndex((dept) => dept.id === id)

  if (index === -1) {
    throw new Error('Department not found.')
  }

  const trimmedName = (payload?.name || '').trim()
  const duplicate = departments.some(
    (dept) =>
      dept.id !== id && dept.name.toLowerCase() === trimmedName.toLowerCase()
  )
  if (duplicate) {
    throw new Error(`Department "${trimmedName}" already exists.`)
  }

  const updated = {
    ...departments[index],
    name: trimmedName,
    head_name: payload?.head_name || null,
  }

  const next = [...departments]
  next[index] = updated
  writeJsonArray(DEMO_DEPARTMENTS_KEY, next)
  return updated
}

export function removeDemoDepartment(id) {
  ensureDemoDataInitialized()
  const departments = readJsonArray(DEMO_DEPARTMENTS_KEY) || []
  const recommendations = readJsonArray(DEMO_RECOMMENDATIONS_KEY) || []

  const nextDepartments = departments.filter((dept) => dept.id !== id)
  const nextRecommendations = recommendations.map((rec) =>
    rec.department_id === id ? { ...rec, department_id: null } : rec
  )

  writeJsonArray(DEMO_DEPARTMENTS_KEY, nextDepartments)
  writeJsonArray(DEMO_RECOMMENDATIONS_KEY, nextRecommendations)
}

export function getDemoRecommendations() {
  ensureDemoDataInitialized()
  const departments = readJsonArray(DEMO_DEPARTMENTS_KEY) || []
  const recommendations = readJsonArray(DEMO_RECOMMENDATIONS_KEY) || []
  const deptById = new Map(departments.map((d) => [d.id, { id: d.id, name: d.name }]))

  return [...recommendations]
    .map((rec) => ({
      ...rec,
      departments: rec.department_id ? deptById.get(rec.department_id) || null : null,
    }))
    .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))
}

export function getDemoRecommendationById(id) {
  ensureDemoDataInitialized()
  const recommendations = readJsonArray(DEMO_RECOMMENDATIONS_KEY) || []
  const found = recommendations.find((rec) => rec.id === id)
  if (!found) {
    throw new Error('Recommendation not found.')
  }
  return { ...found }
}

export function addDemoRecommendation(payload) {
  ensureDemoDataInitialized()
  const recommendations = readJsonArray(DEMO_RECOMMENDATIONS_KEY) || []
  const nowIso = new Date().toISOString()

  const created = {
    id: generateId(),
    reference_code: payload.reference_code,
    title: payload.title,
    description: payload.description ?? null,
    priority: payload.priority || 'Medium',
    status: payload.status || 'Pending',
    department_id: payload.department_id || null,
    assigned_person: payload.assigned_person,
    due_date: payload.due_date,
    notes: payload.notes ?? null,
    created_at: nowIso,
    updated_at: nowIso,
  }

  writeJsonArray(DEMO_RECOMMENDATIONS_KEY, [...recommendations, created])
  return created
}

export function editDemoRecommendation(id, payload) {
  ensureDemoDataInitialized()
  const recommendations = readJsonArray(DEMO_RECOMMENDATIONS_KEY) || []
  const index = recommendations.findIndex((rec) => rec.id === id)

  if (index === -1) {
    throw new Error('Recommendation not found.')
  }

  const updated = {
    ...recommendations[index],
    ...payload,
    updated_at: new Date().toISOString(),
  }

  const next = [...recommendations]
  next[index] = updated
  writeJsonArray(DEMO_RECOMMENDATIONS_KEY, next)
  return updated
}

export function removeDemoRecommendation(id) {
  ensureDemoDataInitialized()
  const recommendations = readJsonArray(DEMO_RECOMMENDATIONS_KEY) || []
  const next = recommendations.filter((rec) => rec.id !== id)
  writeJsonArray(DEMO_RECOMMENDATIONS_KEY, next)
}
