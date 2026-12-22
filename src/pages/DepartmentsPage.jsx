import { useEffect, useState } from 'react'
import { Building2, Check, CheckCircle2, Pencil, Plus, Trash2, X } from 'lucide-react'
import { ConfirmModal } from '../components/common/ConfirmModal'
import {
  createDepartment,
  deleteDepartment,
  fetchDepartments,
  fetchRecommendations,
  updateDepartment,
} from '../services/auditService'

export function DepartmentsPage() {
  const [departments, setDepartments] = useState([])
  const [recommendationCounts, setRecommendationCounts] = useState({})
  const [openCounts, setOpenCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [name, setName] = useState('')
  const [headName, setHeadName] = useState('')
  const [saving, setSaving] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editHeadName, setEditHeadName] = useState('')
  const [updating, setUpdating] = useState(false)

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
    setSuccessMessage('')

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
      setSuccessMessage(`Department "${created.name}" added successfully.`)
    } catch (err) {
      setError(err?.message || 'Failed to add department.')
    } finally {
      setSaving(false)
    }
  }

  function startEditing(dept) {
    setError('')
    setSuccessMessage('')
    setEditingId(dept.id)
    setEditName(dept.name || '')
    setEditHeadName(dept.head_name || '')
  }

  function cancelEditing() {
    setEditingId(null)
    setEditName('')
    setEditHeadName('')
  }

  async function handleSaveEdit(deptId) {
    setError('')
    setSuccessMessage('')

    const trimmedName = editName.trim()
    if (!trimmedName) {
      setError('Department name cannot be empty.')
      return
    }

    setUpdating(true)
    try {
      const updated = await updateDepartment(deptId, {
        name: trimmedName,
        head_name: editHeadName.trim() || null,
      })
      setDepartments((prev) =>
        prev
          .map((dept) => (dept.id === deptId ? updated : dept))
          .sort((a, b) => a.name.localeCompare(b.name))
      )
      setEditingId(null)
      setSuccessMessage(`Department "${updated.name}" updated successfully.`)
    } catch (err) {
      setError(err?.message || 'Failed to update department.')
    } finally {
      setUpdating(false)
    }
  }

  async function handleConfirmDelete() {
    if (!targetToDelete) return
    setDeleting(true)
    setError('')
    setSuccessMessage('')

    try {
      await deleteDepartment(targetToDelete.id)
      const deletedName = targetToDelete.name
      setDepartments((prev) =>
        prev.filter((dept) => dept.id !== targetToDelete.id)
      )
      if (editingId === targetToDelete.id) {
        cancelEditing()
      }
      setTargetToDelete(null)
      setSuccessMessage(`Department "${deletedName}" deleted.`)
    } catch (err) {
      setError(err?.message || 'Failed to delete department.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200/80">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
          Departments
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage university departments responsible for implementing audit recommendations.
        </p>
      </div>

      {successMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2
              className="w-4 h-4 text-emerald-600 shrink-0"
              strokeWidth={1.75}
            />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss notification"
            className="p-1 text-emerald-700 hover:text-emerald-900 shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Add Department Form */}
      <form
        onSubmit={handleAddDepartment}
        className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Add New Department
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5 min-w-0">
            <label
              htmlFor="dept-name"
              className="block text-xs font-medium text-slate-700 mb-1.5"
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
              className="block text-xs font-medium text-slate-700 mb-1.5"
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
              className="w-full h-10 inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-[#0F2744] hover:bg-[#17365D] text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              <Plus className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{saving ? 'Adding...' : 'Add'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Departments Table */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between rounded-t-xl">
          <h2 className="text-sm font-semibold text-slate-900">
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
          <div className="overflow-x-auto rounded-b-xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-slate-500 text-[11px] uppercase tracking-wider border-b border-slate-200">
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
              <tbody className="divide-y divide-slate-100">
                {departments.map((dept) => {
                  const totalCount = recommendationCounts[dept.id] || 0
                  const openCount = openCounts[dept.id] || 0
                  const isEditingRow = editingId === dept.id

                  return (
                    <tr key={dept.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5 font-medium text-slate-900 min-w-[200px]">
                        {isEditingRow ? (
                          <input
                            type="text"
                            aria-label="Edit department name"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg border border-blue-400 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                          />
                        ) : (
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 shrink-0 rounded-lg bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-700/10 flex items-center justify-center">
                              <Building2 className="w-4 h-4" strokeWidth={1.75} />
                            </span>
                            <span className="break-words">{dept.name}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 min-w-[160px] break-words">
                        {isEditingRow ? (
                          <input
                            type="text"
                            aria-label="Edit department head"
                            value={editHeadName}
                            onChange={(e) => setEditHeadName(e.target.value)}
                            placeholder="Department head"
                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                          />
                        ) : (
                          dept.head_name || '—'
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {totalCount}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium leading-none ring-1 ring-inset ${
                            openCount > 0
                              ? 'bg-amber-50 text-amber-800 ring-amber-600/20'
                              : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                          }`}
                        >
                          {openCount}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {isEditingRow ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={updating}
                              onClick={() => handleSaveEdit(dept.id)}
                              className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#0F2744] hover:bg-[#17365D] text-xs font-medium text-white transition-colors disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>{updating ? 'Saving...' : 'Save'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={updating}
                              onClick={cancelEditing}
                              className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>Cancel</span>
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditing(dept)}
                              className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setTargetToDelete(dept)}
                              className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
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
