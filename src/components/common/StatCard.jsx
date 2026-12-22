const TONE_STYLES = {
  blue: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-700/10',
  amber: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/15',
  sky: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/15',
  emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15',
  red: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/15',
}

export function StatCard({ title, value, subtitle, icon: Icon, tone = 'blue' }) {
  const iconStyle = TONE_STYLES[tone] || TONE_STYLES.blue

  return (
    <div className="h-full bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between min-w-0">
      <div className="flex items-start justify-between gap-3 min-h-[2.5rem]">
        <p className="text-[12px] font-medium uppercase tracking-wide text-slate-500 leading-5 min-w-0 break-words">
          {title}
        </p>
        {Icon && (
          <div
            className={`w-10 h-10 shrink-0 rounded-lg flex items-center justify-center ${iconStyle}`}
          >
            <Icon className="w-5 h-5" strokeWidth={1.75} />
          </div>
        )}
      </div>

      <div className="mt-3">
        <p className="text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-900 leading-none tabular-nums">
          {value}
        </p>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 min-w-0">
        <p className="text-xs text-slate-500 leading-4 truncate">
          {subtitle || '\u00A0'}
        </p>
      </div>
    </div>
  )
}
