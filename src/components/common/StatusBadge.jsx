import { isRecommendationOverdue } from '../../utils/recommendationHelpers'

const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-blue-50 text-blue-800 border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
}

const PRIORITY_STYLES = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
}

export function StatusBadge({ recommendation, showOverdueTag = true }) {
  const status = recommendation?.status || 'Pending'
  const overdue = showOverdueTag && isRecommendationOverdue(recommendation)
  const badgeClass =
    STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium leading-none whitespace-nowrap border ${badgeClass}`}
      >
        {status}
      </span>
      {overdue && (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold leading-none whitespace-nowrap bg-red-50 text-red-700 border border-red-200">
          Overdue
        </span>
      )}
    </div>
  )
}

export function PriorityBadge({ priority }) {
  const badgeClass =
    PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-700 border-slate-200'

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium leading-none whitespace-nowrap border ${badgeClass}`}
    >
      {priority || 'Medium'}
    </span>
  )
}
