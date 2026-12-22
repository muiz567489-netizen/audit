const PRIORITY_META = {
  High: {
    barClass: 'bg-rose-600',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
  Medium: {
    barClass: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  Low: {
    barClass: 'bg-blue-700',
    badgeClass: 'bg-blue-50 text-blue-700 ring-blue-700/15',
  },
}

export function PriorityDistributionChart({ priorityData = [], total = 0 }) {
  return (
    <div className="h-full bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] print:break-inside-avoid flex flex-col min-w-0">
      <div className="pb-4 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-900">
          Priority Distribution
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Risk exposure across High, Medium, and Low findings
        </p>
      </div>

      {total === 0 ? (
        <div className="flex-1 flex items-center justify-center py-12 text-center text-sm text-slate-500">
          No priority data available.
        </div>
      ) : (
        <div className="pt-5 space-y-4 min-w-0">
          {priorityData.map((row) => {
            const style = PRIORITY_META[row.priority] || PRIORITY_META.Medium
            return (
              <div key={row.priority} className="min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-medium leading-none ring-1 ring-inset ${style.badgeClass}`}
                    >
                      {row.priority}
                    </span>
                    {row.overdue > 0 && (
                      <span className="text-red-700 font-medium whitespace-nowrap">
                        {row.overdue} overdue
                      </span>
                    )}
                  </div>
                  <span className="font-semibold text-slate-800 tabular-nums shrink-0">
                    {row.count} ({row.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${style.barClass}`}
                    style={{ width: `${row.percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
