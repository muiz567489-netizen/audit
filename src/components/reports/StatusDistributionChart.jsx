import { computePercentage } from '../../utils/recommendationHelpers'

export function StatusDistributionChart({ stats }) {
  const total = stats.total || 0
  const completionPct = computePercentage(stats.completed, total)
  const overduePct = computePercentage(stats.overdue, total)

  const segments = [
    {
      label: 'Completed',
      count: stats.completed,
      percentage: computePercentage(stats.completed, total),
      stroke: '#059669',
      dotClass: 'bg-emerald-600',
      textClass: 'text-emerald-700',
    },
    {
      label: 'In Progress',
      count: stats.inProgress,
      percentage: computePercentage(stats.inProgress, total),
      stroke: '#1d4ed8',
      dotClass: 'bg-blue-700',
      textClass: 'text-blue-800',
    },
    {
      label: 'Pending',
      count: stats.pending,
      percentage: computePercentage(stats.pending, total),
      stroke: '#d97706',
      dotClass: 'bg-amber-500',
      textClass: 'text-amber-700',
    },
  ]

  const radius = 54
  const circumference = 2 * Math.PI * radius

  const arcs = []
  let cumulativeFraction = 0
  if (total > 0) {
    for (const seg of segments) {
      const fraction = seg.count / total
      const dashLength = fraction * circumference
      const dashOffset = -cumulativeFraction * circumference
      cumulativeFraction += fraction
      if (seg.count > 0) {
        arcs.push({ ...seg, dashLength, dashOffset })
      }
    }
  }

  return (
    <div className="h-full bg-white rounded-xl border border-slate-200 p-5 shadow-xs break-inside-avoid flex flex-col min-w-0">
      <div className="pb-4 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-900">
          Status Distribution
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Share of recommendations by implementation status
        </p>
      </div>

      {total === 0 ? (
        <div className="flex-1 flex items-center justify-center py-12 text-center text-sm text-slate-500">
          No recommendation records available to chart.
        </div>
      ) : (
        <div className="pt-5 flex-1 flex flex-col items-center gap-5 min-w-0">
          {/* SVG Donut Chart */}
          <div className="relative w-32 h-32 shrink-0">
            <svg
              viewBox="0 0 140 140"
              className="w-full h-full -rotate-90"
              role="img"
              aria-label="Recommendation status distribution donut chart"
            >
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="16"
              />
              {arcs.map((arc) => (
                <circle
                  key={arc.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={arc.stroke}
                  strokeWidth="16"
                  strokeDasharray={`${arc.dashLength} ${circumference}`}
                  strokeDashoffset={arc.dashOffset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
              <span className="text-xl font-semibold text-slate-900 tabular-nums">
                {completionPct}%
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Completed
              </span>
            </div>
          </div>

          {/* Breakdown Legend */}
          <div className="w-full space-y-2.5 min-w-0">
            {segments.map((seg) => (
              <div
                key={seg.label}
                className="flex items-center justify-between gap-3 text-sm min-w-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.dotClass}`}
                  />
                  <span className="font-medium text-slate-700 truncate">
                    {seg.label}
                  </span>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <span className={`font-semibold ${seg.textClass}`}>
                    {seg.count}
                  </span>
                  <span className="ml-1.5 text-xs text-slate-500">
                    ({seg.percentage}%)
                  </span>
                </div>
              </div>
            ))}

            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3 text-xs min-w-0">
              <span className="font-medium text-red-700 min-w-0 break-words">
                Overdue (Open)
              </span>
              <span className="font-semibold text-red-700 tabular-nums shrink-0">
                {stats.overdue} ({overduePct}%)
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
