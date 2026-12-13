import { Calendar, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return null;

  const navLinkClass = (path: string) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium transition sm:px-3 sm:text-sm ${
      location.pathname === path
        ? 'bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
            <Ticket className="h-5 w-5 text-white" />
          </div>
          <div className="flex items-center">
            <span className="text-lg font-bold tracking-tight text-white">EventHub</span>
            <span className="ml-2 hidden whitespace-nowrap rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-400 lg:inline">
              Live Tickets
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link to="/" className={navLinkClass('/')}>
            <Calendar className="h-4 w-4 shrink-0" />
            <span>Events</span>
          </Link>
          <Link to="/bookings" className={navLinkClass('/bookings')}>
            <Ticket className="h-4 w-4 shrink-0" />
            <span>My Bookings</span>
          </Link>
          {user.role === 'admin' && (
            <Link to="/admin" className={navLinkClass('/admin')}>
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Admin</span>
            </Link>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden whitespace-nowrap text-right md:block">
            <p className="text-sm font-medium text-slate-200">{user.name}</p>
            <p className="text-xs uppercase tracking-wider text-indigo-400">{user.role}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300 sm:px-3 sm:text-sm"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
