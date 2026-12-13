import { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Compass,
  Grid,
  Home,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Ticket,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  if (isAuthPage) return null;

  const isActive = (path: string) => location.pathname === path;

  const navItemClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-200 ${
      active
        ? 'bg-violet-500/20 text-white ring-1 ring-violet-400/40 shadow-sm shadow-violet-500/20'
        : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }`;

  const handleLogout = () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <div className="glass-panel mx-auto flex max-w-7xl items-center justify-between rounded-2xl px-4 py-2.5 shadow-2xl shadow-black/50">
        {/* Brand Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-purple-600 to-cyan-500 shadow-lg shadow-violet-500/30">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-display text-lg font-bold tracking-[0.16em] text-white">
            EVENTRA
          </span>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1 lg:flex">
          <Link to="/" className={navItemClass(isActive('/'))}>
            <Home className="h-3.5 w-3.5 text-violet-300" />
            <span>Home</span>
          </Link>
          <Link to="/events" className={navItemClass(isActive('/events'))}>
            <Compass className="h-3.5 w-3.5 text-cyan-300" />
            <span>Explore Events</span>
          </Link>
          <a href="/#categories" className={navItemClass(false)}>
            <Grid className="h-3.5 w-3.5 text-purple-300" />
            <span>Categories</span>
          </a>
          {user && (
            <Link to="/bookings" className={navItemClass(isActive('/bookings'))}>
              <Ticket className="h-3.5 w-3.5 text-emerald-300" />
              <span>My Bookings</span>
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin" className={navItemClass(isActive('/admin'))}>
              <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
              <span>Admin</span>
            </Link>
          )}
        </nav>

        {/* Right Auth / Profile Controls */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {!user ? (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-white/5 hover:text-white"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-1.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 transition hover:brightness-110"
              >
                Register
              </Link>
            </>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
                className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-2 pr-3 text-left transition hover:border-violet-400/40 hover:bg-white/[0.08]"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 text-xs font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-white">{user.name}</p>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-cyan-300">
                    {user.role}
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {dropdownOpen && (
                <div className="glass-card absolute right-0 mt-2 w-56 rounded-2xl p-2 shadow-2xl shadow-black/70">
                  <div className="border-b border-white/10 px-3 py-2">
                    <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                    <p className="truncate text-xs text-slate-400">{user.email}</p>
                  </div>
                  <div className="mt-1 space-y-1">
                    <Link
                      to="/events"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5"
                    >
                      <Calendar className="h-4 w-4 text-cyan-300" />
                      Explore Events
                    </Link>
                    <Link
                      to="/bookings"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5"
                    >
                      <Ticket className="h-4 w-4 text-violet-300" />
                      My Bookings
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-amber-300 hover:bg-white/5"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div className="glass-card mx-auto mt-2 max-w-7xl rounded-2xl p-4 shadow-2xl lg:hidden">
          <div className="flex flex-col gap-1.5">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className={navItemClass(isActive('/'))}
            >
              <Home className="h-4 w-4" />
              <span>Home</span>
            </Link>
            <Link
              to="/events"
              onClick={() => setMobileOpen(false)}
              className={navItemClass(isActive('/events'))}
            >
              <Compass className="h-4 w-4" />
              <span>Explore Events</span>
            </Link>
            <a
              href="/#categories"
              onClick={() => setMobileOpen(false)}
              className={navItemClass(false)}
            >
              <Grid className="h-4 w-4" />
              <span>Categories</span>
            </a>
            {user && (
              <Link
                to="/bookings"
                onClick={() => setMobileOpen(false)}
                className={navItemClass(isActive('/bookings'))}
              >
                <Ticket className="h-4 w-4" />
                <span>My Bookings</span>
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={navItemClass(isActive('/admin'))}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Dashboard</span>
              </Link>
            )}
          </div>

          <div className="mt-4 border-t border-white/10 pt-3">
            {!user ? (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl border border-white/10 py-2 text-center text-sm font-medium text-slate-200"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 py-2 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <UserIcon className="h-4 w-4 text-cyan-300" />
                  <div>
                    <p className="text-sm font-semibold text-white">{user.name}</p>
                    <p className="text-xs uppercase text-cyan-300">{user.role}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
