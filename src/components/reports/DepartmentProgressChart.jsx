import { computePercentage } from '../../utils/recommendationHelpers'

export function DepartmentProgressChart({ deptSummaries = [] }) {
  const hasAnyRecommendations = deptSummaries.some((dept) => dept.total > 0)

  return (
    <div className="h-full bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] print:break-inside-avoid flex flex-col min-w-0">
      <div className="pb-4 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-900">
          Department Progress
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Implementation progress and open workload by department
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 shrink-0" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 shrink-0" />
            In Progress
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 shrink-0" />
            Pending
          </span>
        </div>
      </div>

      {deptSummaries.length === 0 || !hasAnyRecommendations ? (
        <div className="flex-1 flex items-center justify-center py-12 text-center text-sm text-slate-500">
          No department recommendation data available.
        </div>
      ) : (
        <div className="pt-4 space-y-4 min-w-0">
          {deptSummaries.map((dept) => {
            const completedPct = computePercentage(dept.completed, dept.total)
            const inProgressPct = computePercentage(dept.inProgress, dept.total)
            const pendingPct = computePercentage(dept.pending, dept.total)

            return (
              <div key={dept.id} className="min-w-0">
                <div className="flex items-start justify-between gap-2 text-xs min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-slate-800 break-words">
                      {dept.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    {dept.overdue > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20 font-medium leading-none">
                        {dept.overdue} overdue
                      </span>
                    )}
                    <span className="text-slate-600 font-medium">
                      {dept.completed}/{dept.total} ({completedPct}%)
                    </span>
                  </div>
                </div>

                <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  {dept.total > 0 && (
                    <>
                      <div
                        className="h-full bg-emerald-600"
                        style={{ width: `${completedPct}%` }}
                        title={`Completed: ${dept.completed}`}
                      />
                      <div
                        className="h-full bg-blue-700"
                        style={{ width: `${inProgressPct}%` }}
                        title={`In Progress: ${dept.inProgress}`}
                      />
                      <div
                        className="h-full bg-amber-500"
                        style={{ width: `${pendingPct}%` }}
                        title={`Pending: ${dept.pending}`}
                      />
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
