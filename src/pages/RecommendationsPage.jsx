import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { ConfirmModal } from '../components/common/ConfirmModal'
import { PriorityBadge, StatusBadge } from '../components/common/StatusBadge'
import {
  deleteRecommendation,
  fetchDepartments,
  fetchRecommendations,
} from '../services/auditService'
import {
  formatDisplayDate,
  isRecommendationOverdue,
} from '../utils/recommendationHelpers'

export function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [departmentFilter, setDepartmentFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')

  const [targetToDelete, setTargetToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadData() {
      try {
        const [recs, depts] = await Promise.all([
          fetchRecommendations(),
          fetchDepartments(),
        ])
        if (isMounted) {
          setRecommendations(recs)
          setDepartments(depts)
        }
      } catch (err) {
        if (isMounted) {
          setError(err?.message || 'Failed to load recommendations.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadData()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredRecommendations = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return recommendations.filter((item) => {
      if (statusFilter === 'Overdue') {
        if (!isRecommendationOverdue(item)) return false
      } else if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false
      }

      if (
        departmentFilter !== 'All' &&
        item.department_id !== departmentFilter
      ) {
        return false
      }

      if (priorityFilter !== 'All' && item.priority !== priorityFilter) {
        return false
      }

      if (!query) return true

      const searchable = [
        item.reference_code,
        item.title,
        item.description,
        item.assigned_person,
        item.departments?.name,
        item.notes,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return searchable.includes(query)
    })
  }, [
    recommendations,
    searchTerm,
    statusFilter,
    departmentFilter,
    priorityFilter,
  ])

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    statusFilter !== 'All' ||
    departmentFilter !== 'All' ||
    priorityFilter !== 'All'

  function clearFilters() {
    setSearchTerm('')
    setStatusFilter('All')
    setDepartmentFilter('All')
    setPriorityFilter('All')
  }

  async function handleConfirmDelete() {
    if (!targetToDelete) return
    setDeleting(true)
    setError('')

    try {
      await deleteRecommendation(targetToDelete.id)
      setRecommendations((prev) =>
        prev.filter((item) => item.id !== targetToDelete.id)
      )
      setTargetToDelete(null)
    } catch (err) {
      setError(err?.message || 'Failed to delete recommendation.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-800">
            Audit Register
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
            Audit Recommendations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, update, and track audit recommendations across departments.
          </p>
        </div>

        <Link
          to="/recommendations/new"
          className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#0F2744] hover:bg-blue-900 text-white text-sm font-medium transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>Add Recommendation</span>
        </Link>
      </section>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Search and Filter Controls */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="sm:col-span-2 lg:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by ref no., title, person, or department..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue Only</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by department"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            >
              <option value="All">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
          <span>
            Showing <strong className="font-semibold text-slate-800">{filteredRecommendations.length}</strong> of{' '}
            <strong className="font-semibold text-slate-800">{recommendations.length}</strong> recommendation(s)
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </section>

      {/* Recommendations Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Loading recommendations...
          </div>
        ) : filteredRecommendations.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              No matching audit recommendations found.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {hasActiveFilters
                ? 'Try resetting or adjusting your search and filters.'
                : 'Click "Add Recommendation" to create your first record.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5 font-semibold whitespace-nowrap">Ref No.</th>
                  <th className="px-4 py-3.5 font-semibold">Title</th>
                  <th className="px-4 py-3.5 font-semibold">Department</th>
                  <th className="px-4 py-3.5 font-semibold">Assigned Person</th>
                  <th className="px-4 py-3.5 font-semibold">Priority</th>
                  <th className="px-4 py-3.5 font-semibold whitespace-nowrap">Due Date</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-4 py-3.5 font-semibold text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRecommendations.map((item) => {
                  const overdue = isRecommendationOverdue(item)
                  return (
                    <tr key={item.id} className="hover:bg-blue-50/30">
                      <td className="px-4 py-3.5 font-semibold text-blue-800 whitespace-nowrap">
                        {item.reference_code}
                      </td>
                      <td className="px-4 py-3.5 min-w-[220px] max-w-sm break-words">
                        <div className="font-medium text-slate-900">
                          {item.title}
                        </div>
                        {item.description && (
                          <div className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 min-w-[140px] break-words">
                        {item.departments?.name || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {item.assigned_person}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <PriorityBadge priority={item.priority} />
                      </td>
                      <td
                        className={`px-4 py-3.5 whitespace-nowrap font-medium tabular-nums ${
                          overdue ? 'text-red-700' : 'text-slate-700'
                        }`}
                      >
                        {formatDisplayDate(item.due_date)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge recommendation={item} />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/recommendations/${item.id}/edit`}
                            className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-800 hover:border-blue-200 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Edit</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setTargetToDelete(item)}
                            className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Delete</span>
                          </button>
                        </div>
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
        title="Delete Recommendation"
        message={
          targetToDelete
            ? `Are you sure you want to delete "${targetToDelete.reference_code} — ${targetToDelete.title}"? This action cannot be undone.`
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
