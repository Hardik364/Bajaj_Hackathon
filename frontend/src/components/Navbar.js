import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Home, Dumbbell, Trophy, User, LogOut, Sun, Moon, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { Avatar, Wordmark } from './ui';

const LINKS = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/exercise', label: 'Train', icon: Dumbbell },
  { to: '/challenges', label: 'Challenges', icon: Trophy },
  { to: '/profile', label: 'Profile', icon: User },
];

export function ThemeToggle() {
  const { isDarkMode, toggleTheme } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      className="btn-ghost h-10 w-10 p-0"
      aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDarkMode ? 'Light mode' : 'Dark mode'}
    >
      {isDarkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}

function UserMenu() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const name = currentUser.displayName || currentUser.email?.split('@')[0] || 'You';

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const signOut = async () => {
    setOpen(false);
    try {
      await logout();
      navigate('/');
      toast.info('Signed out. See you next workout!');
    } catch {
      toast.error('Could not sign out. Please try again.');
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-full p-1 pr-2 transition hover:bg-surface-2"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar name={name} size="h-8 w-8 text-xs" />
        <ChevronDown className={`h-4 w-4 text-muted transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-60 origin-top-right animate-scale-in rounded-2xl border border-line bg-surface p-2 shadow-lift">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-xs text-muted">{currentUser.email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link role="menuitem" to="/profile" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-surface-2">
            <User className="h-4 w-4 text-muted" /> Profile
          </Link>
          <button role="menuitem" onClick={signOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-coral hover:bg-coral/10">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { currentUser } = useAuth();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const onAuthPage = ['/login', '/signup'].includes(location.pathname);

  return (
    <>
      {!onAuthPage && (
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled ? 'border-b border-line/80 bg-bg/80 backdrop-blur-xl' : 'border-b border-transparent bg-transparent'
        }`}
      >
        <nav className="container-app flex h-16 items-center justify-between gap-4" aria-label="Main">
          <Link to={currentUser ? '/home' : '/'} aria-label="FlexItOut home" className="rounded-lg">
            <Wordmark />
          </Link>

          {currentUser && (
            <div className="hidden items-center gap-1 rounded-2xl border border-line bg-surface/70 p-1 backdrop-blur md:flex">
              {LINKS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                      isActive ? 'bg-ink text-bg' : 'text-muted hover:bg-surface-2 hover:text-ink'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </NavLink>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            {currentUser ? (
              <UserMenu />
            ) : (
              !onAuthPage && (
                <>
                  <Link to="/login" className="btn-ghost hidden sm:inline-flex">
                    Sign in
                  </Link>
                  <Link to="/signup" className="btn-primary">
                    Get started
                  </Link>
                </>
              )
            )}
          </div>
        </nav>
      </header>
      )}

      {currentUser && (
        <nav
          aria-label="Main mobile"
          className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/90 pt-1.5 backdrop-blur-xl md:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-4">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition ${
                    isActive ? 'text-ink' : 'text-muted'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`grid h-8 w-12 place-items-center rounded-full transition ${isActive ? 'bg-accent text-accent-ink' : ''}`}>
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
