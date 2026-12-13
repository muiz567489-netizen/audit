const TONE_STYLES = {
  blue: 'bg-blue-50 text-blue-800 border-blue-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  sky: 'bg-sky-50 text-sky-700 border-sky-100',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  red: 'bg-red-50 text-red-700 border-red-100',
}

export function StatCard({ title, value, subtitle, icon: Icon, tone = 'blue' }) {
  const iconStyle = TONE_STYLES[tone] || TONE_STYLES.blue

  return (
    <div className="h-full bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between min-w-0">
      {/* Top Row: fixed minimum height keeps numbers aligned whether title is 1 or 2 lines */}
      <div className="flex items-start justify-between gap-3 min-h-[2.5rem]">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 leading-5 min-w-0 break-words">
          {title}
        </p>
        {Icon && (
          <div
            className={`w-10 h-10 shrink-0 rounded-lg border flex items-center justify-center ${iconStyle}`}
          >
            <Icon className="w-5 h-5" strokeWidth={1.75} />
          </div>
        )}
      </div>

      {/* Metric Value */}
      <div className="mt-3">
        <p className="text-3xl font-semibold tracking-tight text-slate-900 leading-none tabular-nums">
          {value}
        </p>
      </div>

      {/* Supporting Text */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 min-w-0">
        <p className="text-xs text-slate-500 leading-4 truncate">
          {subtitle || '\u00A0'}
        </p>
      </div>
    </div>
  )
}
