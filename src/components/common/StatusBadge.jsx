import { isRecommendationOverdue } from '../../utils/recommendationHelpers'

const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  'In Progress': 'bg-blue-50 text-blue-700 ring-blue-700/15',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
}

const PRIORITY_STYLES = {
  High: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Medium: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  Low: 'bg-slate-100 text-slate-700 ring-slate-500/20',
}

export function StatusBadge({ recommendation, showOverdueTag = true }) {
  const status = recommendation?.status || 'Pending'
  const overdue = showOverdueTag && isRecommendationOverdue(recommendation)
  const badgeClass =
    STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20'

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium leading-none whitespace-nowrap ring-1 ring-inset ${badgeClass}`}
      >
        {status}
      </span>
      {overdue && (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold leading-none whitespace-nowrap bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20">
          Overdue
        </span>
      )}
    </div>
  )
}

export function PriorityBadge({ priority }) {
  const badgeClass =
    PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-700 ring-slate-500/20'

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium leading-none whitespace-nowrap ring-1 ring-inset ${badgeClass}`}
    >
      {priority || 'Medium'}
    </span>
  )
}
