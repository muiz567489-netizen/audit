import { useEffect, useState } from 'react'
import { Building2, Plus, Trash2 } from 'lucide-react'
import { ConfirmModal } from '../components/common/ConfirmModal'
import {
  createDepartment,
  deleteDepartment,
  fetchDepartments,
  fetchRecommendations,
} from '../services/auditService'

export function DepartmentsPage() {
  const [departments, setDepartments] = useState([])
  const [recommendationCounts, setRecommendationCounts] = useState({})
  const [openCounts, setOpenCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [headName, setHeadName] = useState('')
  const [saving, setSaving] = useState(false)

  const [targetToDelete, setTargetToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadDepartments() {
      try {
        const [depts, recs] = await Promise.all([
          fetchDepartments(),
          fetchRecommendations(),
        ])

        if (!isMounted) return

        const totalMap = {}
        const openMap = {}
        for (const rec of recs) {
          if (rec.department_id) {
            totalMap[rec.department_id] = (totalMap[rec.department_id] || 0) + 1
            if (rec.status !== 'Completed') {
              openMap[rec.department_id] = (openMap[rec.department_id] || 0) + 1
            }
          }
        }

        setDepartments(depts)
        setRecommendationCounts(totalMap)
        setOpenCounts(openMap)
      } catch (err) {
        if (isMounted) {
          setError(err?.message || 'Failed to load departments.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadDepartments()
    return () => {
      isMounted = false
    }
  }, [])

  async function handleAddDepartment(event) {
    event.preventDefault()
    setError('')

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Please enter a department name.')
      return
    }

    setSaving(true)
    try {
      const created = await createDepartment({
        name: trimmedName,
        head_name: headName.trim() || null,
      })
      setDepartments((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      )
      setName('')
      setHeadName('')
    } catch (err) {
      setError(err?.message || 'Failed to add department.')
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmDelete() {
    if (!targetToDelete) return
    setDeleting(true)
    setError('')

    try {
      await deleteDepartment(targetToDelete.id)
      setDepartments((prev) =>
        prev.filter((dept) => dept.id !== targetToDelete.id)
      )
      setTargetToDelete(null)
    } catch (err) {
      setError(err?.message || 'Failed to delete department.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-800">
          Organizational Units
        </p>
        <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
          Departments
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage university departments responsible for implementing audit recommendations.
        </p>
      </section>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Add Department Form */}
      <form
        onSubmit={handleAddDepartment}
        className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-3">
          Add New Department
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5 min-w-0">
            <label
              htmlFor="dept-name"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Department Name <span className="text-red-500">*</span>
            </label>
            <input
              id="dept-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Examination Office"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div className="sm:col-span-5 min-w-0">
            <label
              htmlFor="dept-head"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Department Head (Optional)
            </label>
            <input
              id="dept-head"
              type="text"
              value={headName}
              onChange={(e) => setHeadName(e.target.value)}
              placeholder="e.g. Dr. Kamran Siddiqui"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-[#0F2744] hover:bg-blue-900 text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              <Plus className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{saving ? 'Adding...' : 'Add'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Departments Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Registered Departments ({departments.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Loading departments...
          </div>
        ) : departments.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No departments found. Add your first department above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">Department</th>
                  <th className="px-4 py-3.5 font-semibold">Department Head</th>
                  <th className="px-4 py-3.5 font-semibold text-right whitespace-nowrap">
                    Total Assigned
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-right whitespace-nowrap">
                    Open Findings
                  </th>
                  <th className="px-4 py-3.5 font-semibold text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {departments.map((dept) => {
                  const totalCount = recommendationCounts[dept.id] || 0
                  const openCount = openCounts[dept.id] || 0
                  return (
                    <tr key={dept.id} className="hover:bg-blue-50/30">
                      <td className="px-4 py-3.5 font-medium text-slate-900 min-w-[200px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 shrink-0 rounded-lg bg-blue-50 text-blue-800 border border-blue-100 flex items-center justify-center">
                            <Building2 className="w-4 h-4" strokeWidth={1.75} />
                          </span>
                          <span className="break-words">{dept.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 min-w-[150px] break-words">
                        {dept.head_name || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {totalCount}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium leading-none border ${
                            openCount > 0
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {openCount}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setTargetToDelete(dept)}
                          className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        isOpen={Boolean(targetToDelete)}
        title="Delete Department"
        message={
          targetToDelete
            ? `Delete "${targetToDelete.name}"? Any recommendations currently linked to it will become Unassigned.`
            : ''
        }
        confirmLabel="Delete"
        isBusy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTargetToDelete(null)}
      />
    </div>
  )
}
