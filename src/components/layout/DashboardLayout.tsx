import { useState } from 'react';
import type { ReactNode } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  BarChart3,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Target,
  X,
} from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, ready: true },
  { to: '/dashboard/transactions', label: 'Transactions', icon: ArrowLeftRight, ready: true },
  { to: '/dashboard/accounts', label: 'Accounts', icon: Landmark, ready: true },
  { to: '/dashboard/budgets', label: 'Budgets', icon: Target, ready: true },
  { to: '/dashboard/goals', label: 'Goals', icon: PiggyBank, ready: true },
  { to: '/dashboard/reports', label: 'Reports', icon: BarChart3, ready: true },
];

const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
  <nav className="space-y-1" aria-label="Dashboard navigation">
    {navItems.map(({ to, label, icon: Icon, ready }) => (
      <NavLink
        key={to}
        to={to}
        end={to === '/dashboard'}
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-200 ${
            isActive
              ? 'bg-primary-600 text-white shadow-glow-blue'
              : 'text-navy-500 hover:bg-navy-100/70 hover:text-navy-800 dark:text-navy-300 dark:hover:bg-navy-800 dark:hover:text-white'
          }`
        }
      >
        <Icon size={18} />
        {label}
        {!ready && (
          <span className="ml-auto rounded-full bg-navy-100 px-2 py-0.5 text-[10px] font-semibold text-navy-400 dark:bg-navy-800">
            Soon
          </span>
        )}
      </NavLink>
    ))}
  </nav>
);

const SidebarBody = ({ onNavigate }: { onNavigate?: () => void }) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="mb-8 px-1">
          <Logo linkTo="/" />
        </div>
        <NavLinks onNavigate={onNavigate} />
      </div>
      <div className="space-y-3">
        <div className="rounded-xl bg-surface-light p-4 dark:bg-navy-800/70">
          <p className="text-sm font-semibold text-navy-800 dark:text-white">{user?.fullName}</p>
          <p className="truncate text-xs text-navy-400">{user?.email}</p>
        </div>
        <Button
          variant="ghost"
          fullWidth
          onClick={async () => {
            await signOut();
            navigate('/');
          }}
        >
          <LogOut size={16} />
          Sign out
        </Button>
      </div>
    </div>
  );
};

export const DashboardLayout = ({ children }: { children: ReactNode }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-surface-light dark:bg-navy-950">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-navy-100 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 lg:block">
        <SidebarBody />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-navy-950/50 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              className="fixed inset-y-0 left-0 z-50 w-72 bg-white p-5 dark:bg-navy-900 lg:hidden"
            >
              <button
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="absolute right-4 top-4 rounded-lg p-1.5 text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800"
              >
                <X size={20} />
              </button>
              <SidebarBody onNavigate={() => setDrawerOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main column */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-navy-100 bg-white/80 px-5 py-3.5 backdrop-blur-md dark:border-navy-800 dark:bg-navy-950/80 sm:px-8">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-2 text-navy-500 hover:bg-navy-100 dark:hover:bg-navy-800 lg:hidden"
            >
              <Menu size={20} />
            </button>
            <span className="lg:hidden">
              <Logo size="sm" withWordmark={false} linkTo="/" />
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/dashboard">
              <Button size="sm">Quick Add</Button>
            </Link>
          </div>
        </header>
        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
};
