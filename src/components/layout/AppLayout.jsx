import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Building2,
  CalendarDays,
  FileBarChart2,
  HardDrive,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react'
import { ConfirmModal } from '../common/ConfirmModal'
import { useAuth } from '../../context/useAuth'
import {
  formatDisplayDate,
  getTodayDateString,
} from '../../utils/recommendationHelpers'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/recommendations', label: 'Recommendations', icon: ListChecks, end: true },
  { to: '/recommendations/new', label: 'Add Recommendation', icon: PlusCircle },
  { to: '/departments', label: 'Departments', icon: Building2 },
  { to: '/reports', label: 'Follow-up Reports', icon: FileBarChart2 },
]

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [todayFormatted] = useState(() => formatDisplayDate(getTodayDateString()))
  const { user, isDemoMode, demoRevision, resetDemoData, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      console.error('Sign out failed:', err)
    }
  }

  function handleConfirmResetDemo() {
    resetDemoData()
    setResetModalOpen(false)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-[1px] lg:hidden print:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Enterprise Navy Sidebar */}
      <aside
        className={`z-40 w-64 shrink-0 bg-[#0B1F3A] text-slate-100 flex flex-col border-r border-slate-800/40 max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:transition-transform max-lg:duration-200 lg:static lg:transform-none print:hidden ${
          sidebarOpen ? 'max-lg:translate-x-0' : 'max-lg:-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-9 px-2.5 shrink-0 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-xs font-bold tracking-widest text-white">
              ARTS
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white leading-snug truncate">
                Audit Recommendation
              </p>
              <p className="text-[11px] text-slate-300/80 leading-snug truncate">
                Tracking System
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="px-4 pt-5 pb-2">
          <p className="px-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Workspace
          </p>
        </div>

        <nav className="flex-1 px-3 pb-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `h-10 flex items-center gap-3 px-3 rounded-lg text-[13.5px] font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600/25 text-white ring-1 ring-inset ring-sky-400/30'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3.5 border-t border-white/10 bg-black/15 shrink-0 space-y-2.5">
          <div className="px-3 py-2.5 rounded-lg bg-white/5 border border-white/10">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
              {isDemoMode ? (
                <HardDrive className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              )}
              <span>{isDemoMode ? 'Offline Demo' : 'Authenticated'}</span>
            </div>
            {user?.user_metadata?.full_name && (
              <p className="text-xs font-semibold text-white truncate mt-1">
                {user.user_metadata.full_name}
              </p>
            )}
            <p className="text-[11px] text-slate-300 truncate mt-0.5">
              {user?.email || 'Admin / Auditor'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-medium text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>{isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="min-h-16 sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden h-9 inline-flex items-center gap-2 px-3 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" strokeWidth={1.75} />
              <span className="text-sm font-medium">Menu</span>
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#0F2744] text-white text-[11px] font-bold tracking-wider shrink-0">
                ARTS
              </span>
              <span className="text-sm sm:text-[15px] font-semibold text-slate-900 tracking-tight truncate">
                Audit Recommendation Tracking System
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isDemoMode && (
              <>
                <span className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-amber-50 ring-1 ring-inset ring-amber-600/20 text-xs font-medium text-amber-800">
                  <HardDrive className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Offline Demo Mode</span>
                </span>
                <button
                  type="button"
                  onClick={() => setResetModalOpen(true)}
                  className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Reset Demo Data</span>
                </button>
              </>
            )}

            <div className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-600 tabular-nums">
              <CalendarDays
                className="w-3.5 h-3.5 text-slate-500 shrink-0"
                strokeWidth={1.75}
              />
              <span>{todayFormatted}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0">
          <div key={demoRevision}>
            <Outlet />
          </div>
        </main>
      </div>

      <ConfirmModal
        isOpen={resetModalOpen}
        title="Reset Demo Data"
        message="This will restore all sample departments and recommendations in local browser storage to their initial default values. Your live Supabase database will not be affected."
        confirmLabel="Reset Data"
        onConfirm={handleConfirmResetDemo}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  )
}
