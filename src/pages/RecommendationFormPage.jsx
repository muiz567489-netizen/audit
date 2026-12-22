import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import {
  createRecommendation,
  fetchDepartments,
  fetchRecommendationById,
  updateRecommendation,
} from '../services/auditService'
import {
  extractCalendarDate,
  formatDisplayDate,
  getTodayDateString,
} from '../utils/recommendationHelpers'

function getInitialFormState() {
  return {
    reference_code: '',
    title: '',
    description: '',
    department_id: '',
    assigned_person: '',
    priority: 'Medium',
    due_date: getTodayDateString(),
    status: 'Pending',
    notes: '',
  }
}

export function RecommendationFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const [formData, setFormData] = useState(getInitialFormState)
  const [fieldErrors, setFieldErrors] = useState({})
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadFormResources() {
      setLoading(true)
      setLoadFailed(false)
      setError('')
      setFieldErrors({})
      try {
        const depts = await fetchDepartments()
        let record = null
        if (isEditing) {
          record = await fetchRecommendationById(id)
        }

        if (!isMounted) return
        setDepartments(depts)

        if (record) {
          setFormData({
            reference_code: record.reference_code || '',
            title: record.title || '',
            description: record.description || '',
            department_id: record.department_id || '',
            assigned_person: record.assigned_person || '',
            priority: record.priority || 'Medium',
            due_date: extractCalendarDate(record.due_date) || getTodayDateString(),
            status: record.status || 'Pending',
            notes: record.notes || '',
          })
        } else {
          setFormData({
            ...getInitialFormState(),
            department_id: depts[0]?.id || '',
          })
        }
      } catch (err) {
        if (isMounted) {
          setLoadFailed(true)
          setError(err?.message || 'Failed to load recommendation form.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadFormResources()
    return () => {
      isMounted = false
    }
  }, [id, isEditing])

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  function validateForm() {
    const errors = {}
    if (!formData.reference_code.trim()) {
      errors.reference_code = 'Reference number is required.'
    }
    if (!formData.title.trim()) {
      errors.title = 'Recommendation title is required.'
    }
    if (!formData.assigned_person.trim()) {
      errors.assigned_person = 'Assigned person is required.'
    }
    if (!formData.due_date) {
      errors.due_date = 'Due date is required.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!validateForm()) {
      setError('Please complete all required fields highlighted below.')
      return
    }

    const payload = {
      reference_code: formData.reference_code.trim(),
      title: formData.title.trim(),
      description: formData.description.trim() || null,
      department_id: formData.department_id || null,
      assigned_person: formData.assigned_person.trim(),
      priority: formData.priority,
      due_date: formData.due_date,
      status: formData.status,
      notes: formData.notes.trim() || null,
    }

    setSaving(true)
    try {
      if (isEditing) {
        await updateRecommendation(id, payload)
        navigate('/recommendations', {
          state: {
            successMessage: `Recommendation "${payload.reference_code}" updated successfully.`,
          },
        })
      } else {
        await createRecommendation(payload)
        navigate('/recommendations', {
          state: {
            successMessage: `Recommendation "${payload.reference_code}" created successfully.`,
          },
        })
      }
    } catch (err) {
      setError(err?.message || 'Unable to save recommendation.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Loading form...
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="pb-5 border-b border-slate-200/80">
        <Link
          to="/recommendations"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Back to Recommendations</span>
        </Link>
        <h1 className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
          {isEditing ? 'Edit Audit Recommendation' : 'Add Audit Recommendation'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isEditing
            ? 'Update the recommendation details, responsible owner, or implementation status.'
            : 'Record a new university audit finding and assign departmental responsibility.'}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loadFailed && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden"
        >
          {/* Section 1: Finding Identification */}
          <div className="p-5 sm:p-6 space-y-5 border-b border-slate-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              1. Finding Identification
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="min-w-0">
                <label
                  htmlFor="reference_code"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Reference Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="reference_code"
                  name="reference_code"
                  type="text"
                  required
                  value={formData.reference_code}
                  onChange={handleChange}
                  placeholder="e.g. AUD-2026-004"
                  className={`w-full h-10 px-3 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 ${
                    fieldErrors.reference_code
                      ? 'border-red-400 bg-red-50/30'
                      : 'border-slate-300'
                  }`}
                />
                {fieldErrors.reference_code && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.reference_code}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2 min-w-0">
                <label
                  htmlFor="title"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Recommendation Title <span className="text-red-500">*</span>
                </label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Brief summary of the audit recommendation"
                  className={`w-full h-10 px-3 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 ${
                    fieldErrors.title
                      ? 'border-red-400 bg-red-50/30'
                      : 'border-slate-300'
                  }`}
                />
                {fieldErrors.title && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.title}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="description"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                value={formData.description}
                onChange={handleChange}
                placeholder="Detailed audit observation and recommended corrective action..."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
          </div>

          {/* Section 2: Responsibility & Schedule */}
          <div className="p-5 sm:p-6 space-y-5 border-b border-slate-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              2. Responsibility, Priority &amp; Schedule
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="min-w-0">
                <label
                  htmlFor="department_id"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Responsible Department
                </label>
                <select
                  id="department_id"
                  name="department_id"
                  value={formData.department_id}
                  onChange={handleChange}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                >
                  <option value="">-- Select Department --</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="assigned_person"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Assigned Person <span className="text-red-500">*</span>
                </label>
                <input
                  id="assigned_person"
                  name="assigned_person"
                  type="text"
                  required
                  value={formData.assigned_person}
                  onChange={handleChange}
                  placeholder="e.g. Dr. Sarah Khan"
                  className={`w-full h-10 px-3 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 ${
                    fieldErrors.assigned_person
                      ? 'border-red-400 bg-red-50/30'
                      : 'border-slate-300'
                  }`}
                />
                {fieldErrors.assigned_person && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.assigned_person}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="min-w-0">
                <label
                  htmlFor="priority"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Priority Level
                </label>
                <select
                  id="priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="due_date"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Due Date <span className="text-red-500">*</span>
                </label>
                <input
                  id="due_date"
                  name="due_date"
                  type="date"
                  required
                  value={formData.due_date}
                  onChange={handleChange}
                  className={`w-full h-10 px-3 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 ${
                    fieldErrors.due_date
                      ? 'border-red-400 bg-red-50/30'
                      : 'border-slate-300'
                  }`}
                />
                {formData.due_date && (
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    Selected: {formatDisplayDate(formData.due_date)}
                  </p>
                )}
                {fieldErrors.due_date && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.due_date}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="status"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Implementation Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Follow-up Notes & Actions */}
          <div className="p-5 sm:p-6 space-y-5 bg-slate-50/50">
            <div>
              <label
                htmlFor="notes"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Follow-up Notes
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={2}
                value={formData.notes}
                onChange={handleChange}
                placeholder="Optional progress updates, evidence references, or auditor remarks..."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
              <Link
                to="/recommendations"
                className="h-9 inline-flex items-center px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="h-9 inline-flex items-center gap-2 px-4 rounded-lg bg-[#0F2744] hover:bg-[#17365D] text-white text-sm font-medium transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>
                  {saving
                    ? 'Saving...'
                    : isEditing
                      ? 'Save Changes'
                      : 'Create Recommendation'}
                </span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
