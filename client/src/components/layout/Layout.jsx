import { Outlet, NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  LayoutDashboard, ArrowDownUp, Upload, PiggyBank,
  CreditCard, Tag, LogOut, Wallet,
} from 'lucide-react'

const nav = [
  { to: '/',            label: 'Dashboard',    icon: LayoutDashboard, end: true },
  { to: '/transactions',label: 'Transactions', icon: ArrowDownUp },
  { to: '/import',      label: 'Import',       icon: Upload },
  { to: '/budgets',     label: 'Budgets',      icon: PiggyBank },
  { to: '/accounts',    label: 'Accounts',     icon: CreditCard },
  { to: '/categories',  label: 'Categories',   icon: Tag },
]

export default function Layout() {
  const { user, logout } = useAuth()

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-60 bg-gray-900 flex flex-col shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-2 px-5 py-5 border-b border-gray-800">
          <Wallet className="text-blue-400" size={22} />
          <span className="text-white font-semibold text-base">Finance Tracker</span>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to} to={to} end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                ${isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'}`
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div className="px-4 py-4 border-t border-gray-800">
          <p className="text-gray-500 text-xs truncate mb-2">{user?.email}</p>
          <button
            onClick={logout}
            className="flex items-center gap-2 text-gray-400 hover:text-white text-sm transition-colors"
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-6 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
