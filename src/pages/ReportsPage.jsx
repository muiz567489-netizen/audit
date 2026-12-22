import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  Hourglass,
  Printer,
  Search,
  X,
} from 'lucide-react'
import { StatCard } from '../components/common/StatCard'
import { PriorityBadge, StatusBadge } from '../components/common/StatusBadge'
import { DepartmentProgressChart } from '../components/reports/DepartmentProgressChart'
import { PriorityDistributionChart } from '../components/reports/PriorityDistributionChart'
import { StatusDistributionChart } from '../components/reports/StatusDistributionChart'
import { fetchDepartments, fetchRecommendations } from '../services/auditService'
import {
  computeDepartmentSummaries,
  computePercentage,
  computePriorityDistribution,
  computeSummaryStats,
  formatDisplayDate,
  formatReportTimestamp,
  getTodayDateString,
  isRecommendationOverdue,
} from '../utils/recommendationHelpers'

export function ReportsPage() {
  const [recommendations, setRecommendations] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState('')
  const [error, setError] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [overdueFilter, setOverdueFilter] = useState('All')

  const [generatedTimestamp] = useState(() => formatReportTimestamp(new Date()))
  const [generatedDate] = useState(() => formatDisplayDate(getTodayDateString()))

  useEffect(() => {
    let isMounted = true

    async function loadReportData() {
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
          setError(err?.message || 'Failed to load follow-up report data.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadReportData()
    return () => {
      isMounted = false
    }
  }, [])

  const stats = useMemo(
    () => computeSummaryStats(recommendations),
    [recommendations]
  )

  const deptSummaries = useMemo(
    () => computeDepartmentSummaries(recommendations, departments),
    [recommendations, departments]
  )

  const priorityDistribution = useMemo(
    () => computePriorityDistribution(recommendations),
    [recommendations]
  )

  const filteredReportItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return recommendations.filter((item) => {
      if (departmentFilter === '__unassigned__') {
        if (item.department_id) return false
      } else if (
        departmentFilter !== 'All' &&
        item.department_id !== departmentFilter
      ) {
        return false
      }

      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false
      }
      if (priorityFilter !== 'All' && item.priority !== priorityFilter) {
        return false
      }

      const overdue = isRecommendationOverdue(item)
      if (overdueFilter === 'Overdue' && !overdue) {
        return false
      }
      if (overdueFilter === 'NotOverdue' && overdue) {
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
    departmentFilter,
    statusFilter,
    priorityFilter,
    overdueFilter,
  ])

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    departmentFilter !== 'All' ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    overdueFilter !== 'All'

  function clearFilters() {
    setSearchTerm('')
    setDepartmentFilter('All')
    setStatusFilter('All')
    setPriorityFilter('All')
    setOverdueFilter('All')
  }

  async function handleExportExcel() {
    setExporting(true)
    setError('')
    setExportMessage('')
    try {
      const { exportRecommendationsExcel } = await import(
        '../utils/excelReportExport'
      )
      await exportRecommendationsExcel({
        recommendations: filteredReportItems,
        departments,
        allRecommendations: recommendations,
      })
      setExportMessage(
        `Excel report exported (${filteredReportItems.length} recommendation row(s) + Department Summary).`
      )
    } catch (err) {
      setError(err?.message || 'Failed to generate Excel report.')
    } finally {
      setExporting(false)
    }
  }

  const pendingPct = computePercentage(stats.pending, stats.total)
  const inProgressPct = computePercentage(stats.inProgress, stats.total)
  const completedPct = computePercentage(stats.completed, stats.total)
  const overduePct = computePercentage(stats.overdue, stats.total)

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Generating follow-up report...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header & Export Actions */}
      <div className="pb-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
            Follow-up Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Executive compliance summaries, department progress analytics, and Excel/print exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={exporting || recommendations.length === 0}
            onClick={handleExportExcel}
            className="h-9 inline-flex items-center gap-2 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileSpreadsheet
              className="w-4 h-4 text-emerald-700 shrink-0"
              strokeWidth={1.75}
            />
            <span>{exporting ? 'Exporting...' : 'Export Excel (.xlsx)'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 inline-flex items-center gap-2 px-3.5 rounded-lg bg-[#0F2744] hover:bg-[#17365D] text-white text-sm font-medium transition-colors"
          >
            <Printer className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Printable Report Metadata Banner */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden print:break-inside-avoid">
        <div className="h-1 bg-[#0F2744]" />
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#0F2744] text-white text-[10px] font-bold tracking-wider">
                ARTS
              </span>
              <span className="text-xs font-medium text-slate-500">
                Audit Recommendation Tracking System
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-semibold text-slate-900">
              Audit Recommendation Follow-up Report
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock
                className="w-3.5 h-3.5 text-slate-500 shrink-0"
                strokeWidth={1.75}
              />
              Report Date: <strong className="font-semibold text-slate-900">{generatedDate}</strong>
            </span>
            <span>
              Generated: <strong className="font-semibold text-slate-900">{generatedTimestamp}</strong>
            </span>
            <span>
              Scope: <strong className="font-semibold text-slate-900">{stats.total}</strong> findings /{' '}
              <strong className="font-semibold text-slate-900">{departments.length}</strong> dept(s)
            </span>
          </div>
        </div>
      </section>

      {exportMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2
              className="w-4 h-4 text-emerald-600 shrink-0"
              strokeWidth={1.75}
            />
            <span>{exportMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportMessage('')}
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

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 print:break-inside-avoid">
        <StatCard
          title="Total Recommendations"
          value={stats.total}
          subtitle="All audit findings"
          icon={ClipboardList}
          tone="blue"
        />
        <StatCard
          title="Pending"
          value={stats.pending}
          subtitle={`${pendingPct}% of total`}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="In Progress"
          value={stats.inProgress}
          subtitle={`${inProgressPct}% of total`}
          icon={Hourglass}
          tone="sky"
        />
        <StatCard
          title="Completed"
          value={stats.completed}
          subtitle={`${completedPct}% completion rate`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Overdue"
          value={stats.overdue}
          subtitle={`${overduePct}% past due & open`}
          icon={AlertCircle}
          tone="red"
        />
      </section>

      {/* Visual Analytics Charts */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <StatusDistributionChart stats={stats} />
        <DepartmentProgressChart deptSummaries={deptSummaries} />
        <PriorityDistributionChart
          priorityData={priorityDistribution}
          total={stats.total}
        />
      </section>

      {/* Department-wise Summary Table */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] print:break-inside-avoid">
        <div className="px-5 py-4 border-b border-slate-100 rounded-t-xl">
          <h2 className="text-sm font-semibold text-slate-900">
            Department-wise Compliance Summary
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Breakdown of recommendation counts, overdue exposure, and completion rates per department
          </p>
        </div>

        <div className="overflow-x-auto rounded-b-xl">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-slate-500 text-[11px] uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Department</th>
                <th className="px-4 py-3 font-semibold">Department Head</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold text-right">Pending</th>
                <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                  In Progress
                </th>
                <th className="px-4 py-3 font-semibold text-right">Completed</th>
                <th className="px-4 py-3 font-semibold text-right">Overdue</th>
                <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                  Completion %
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deptSummaries.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No department records available.
                  </td>
                </tr>
              ) : (
                deptSummaries.map((dept) => {
                  const pct = computePercentage(dept.completed, dept.total)
                  return (
                    <tr key={dept.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-medium text-slate-900 min-w-[150px] break-words">
                        {dept.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600 min-w-[140px] break-words">
                        {dept.head_name}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                        {dept.total}
                      </td>
                      <td className="px-4 py-3 text-right text-amber-700 font-medium tabular-nums">
                        {dept.pending}
                      </td>
                      <td className="px-4 py-3 text-right text-blue-700 font-medium tabular-nums">
                        {dept.inProgress}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-700 font-medium tabular-nums">
                        {dept.completed}
                      </td>
                      <td className="px-4 py-3 text-right text-red-700 font-semibold tabular-nums">
                        {dept.overdue}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-800 tabular-nums">
                        {pct}%
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
            {deptSummaries.length > 0 && (
              <tfoot className="bg-slate-50/90 border-t border-slate-200 text-xs font-semibold text-slate-800">
                <tr>
                  <td className="px-4 py-3" colSpan={2}>
                    Total Across All Departments
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {stats.total}
                  </td>
                  <td className="px-4 py-3 text-right text-amber-700 tabular-nums">
                    {stats.pending}
                  </td>
                  <td className="px-4 py-3 text-right text-blue-700 tabular-nums">
                    {stats.inProgress}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-700 tabular-nums">
                    {stats.completed}
                  </td>
                  <td className="px-4 py-3 text-right text-red-700 tabular-nums">
                    {stats.overdue}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {completedPct}%
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* Detailed Follow-up Report Table */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-5 py-4 border-b border-slate-100 space-y-3 rounded-t-xl">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900">
                Detailed Audit Follow-up Register
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Showing {filteredReportItems.length} of {stats.total}{' '}
                recommendation(s)
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="self-start sm:self-auto h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 print:hidden shrink-0"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          {/* Search and Filter Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 print:hidden">
            <div className="sm:col-span-2 lg:col-span-4 relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search ref no., title, owner, or notes..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter report by department"
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="All">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
                <option value="__unassigned__">Unassigned</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter report by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter report by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="All">All Priorities</option>
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter report by overdue status"
                value={overdueFilter}
                onChange={(e) => setOverdueFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="All">All Timelines</option>
                <option value="Overdue">Overdue Only</option>
                <option value="NotOverdue">On Track / Closed</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-b-xl">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-slate-500 text-[11px] uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Ref No.</th>
                <th className="px-4 py-3 font-semibold">Recommendation</th>
                <th className="px-4 py-3 font-semibold">Department</th>
                <th className="px-4 py-3 font-semibold">Assigned Person</th>
                <th className="px-4 py-3 font-semibold">Priority</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Due Date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Follow-up Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReportItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    {recommendations.length === 0
                      ? 'No audit recommendations have been recorded yet.'
                      : 'No recommendations match the selected report filters.'}
                  </td>
                </tr>
              ) : (
                filteredReportItems.map((item) => {
                  const overdue = isRecommendationOverdue(item)
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5 font-semibold text-blue-700 whitespace-nowrap">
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
                      <td className="px-4 py-3.5 text-slate-600 min-w-[140px] break-words">
                        {item.departments?.name || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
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
                      <td className="px-4 py-3.5 text-xs text-slate-600 min-w-[180px] max-w-xs break-words">
                        {item.notes || '—'}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
