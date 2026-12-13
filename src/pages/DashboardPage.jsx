import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileBarChart2,
  Hourglass,
  Plus,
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
  isRecommendationOverdue,
} from '../utils/recommendationHelpers'

export function DashboardPage() {
  const [recommendations, setRecommendations] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadDashboard() {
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
          setError(err?.message || 'Failed to load dashboard data.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadDashboard()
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

  const attentionItems = useMemo(
    () =>
      recommendations
        .filter((item) => item.status !== 'Completed')
        .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))
        .slice(0, 6),
    [recommendations]
  )

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Loading dashboard data from Supabase...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-800">
            Information Systems Audit Overview
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
            Audit Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor implementation status, department progress, and overdue audit recommendations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/reports"
            className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
          >
            <FileBarChart2 className="w-4 h-4 text-blue-800 shrink-0" strokeWidth={1.75} />
            <span>Follow-up Reports</span>
          </Link>
          <Link
            to="/recommendations/new"
            className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#0F2744] hover:bg-blue-900 text-white text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>Add Recommendation</span>
          </Link>
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          title="Total Recommendations"
          value={stats.total}
          subtitle="All tracked audit findings"
          icon={ClipboardList}
          tone="blue"
        />
        <StatCard
          title="Pending"
          value={stats.pending}
          subtitle={`${computePercentage(stats.pending, stats.total)}% of total`}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="In Progress"
          value={stats.inProgress}
          subtitle={`${computePercentage(stats.inProgress, stats.total)}% of total`}
          icon={Hourglass}
          tone="sky"
        />
        <StatCard
          title="Completed"
          value={stats.completed}
          subtitle={`${computePercentage(stats.completed, stats.total)}% completion rate`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Overdue"
          value={stats.overdue}
          subtitle={`${computePercentage(stats.overdue, stats.total)}% past due & open`}
          icon={AlertCircle}
          tone="red"
        />
      </section>

      {/* Analytics Charts */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <StatusDistributionChart stats={stats} />
        <DepartmentProgressChart deptSummaries={deptSummaries} />
        <PriorityDistributionChart
          priorityData={priorityDistribution}
          total={stats.total}
        />
      </section>

      {/* Action Required / Upcoming Deadlines Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              Open &amp; Overdue Recommendations
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Prioritized by earliest due date for immediate audit follow-up
            </p>
          </div>
          <Link
            to="/recommendations"
            className="h-8 inline-flex items-center px-3 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-100 text-xs font-medium text-blue-800 transition-colors shrink-0"
          >
            View All Recommendations
          </Link>
        </div>

        {attentionItems.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No open recommendations found. All items are completed or none have been added yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Ref No.</th>
                  <th className="px-4 py-3 font-semibold">Title</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Assigned Person</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Due Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attentionItems.map((item) => {
                  const overdue = isRecommendationOverdue(item)
                  return (
                    <tr key={item.id} className="hover:bg-blue-50/30">
                      <td className="px-4 py-3.5 font-semibold text-blue-800 whitespace-nowrap">
                        <Link
                          to={`/recommendations/${item.id}/edit`}
                          className="hover:underline"
                        >
                          {item.reference_code}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-900 min-w-[200px] max-w-sm break-words">
                        {item.title}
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
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
