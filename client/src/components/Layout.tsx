import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Scale, Menu, X, LayoutDashboard, Bookmark, ShieldCheck, LogOut, User as UserIcon, ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui';

const NAV_LINKS = [
  { to: '/notes', label: 'Notes Library' },
  { to: '/examples', label: 'Examples' },
  { to: '/quizzes', label: 'Quizzes' },
  { to: '/flashcards', label: 'Flashcards' },
  { to: '/activities', label: 'Practice' },
  { to: '/indian-law', label: 'Indian Law' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md no-print">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm group-hover:bg-royal-600 transition-colors">
              <Scale className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-lg font-extrabold tracking-tight text-navy-900">Termwise</span>
              <span className="hidden sm:block text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Digital Legal Literacy
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 text-royal-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="hidden lg:flex items-center gap-2.5">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50 transition"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-royal-600 text-xs font-bold text-white">
                    {user.avatar_initials}
                  </span>
                  <span className="max-w-[120px] truncate">{user.full_name}</span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-elevated">
                      <div className="border-b border-slate-100 px-3.5 py-2">
                        <p className="text-xs font-semibold text-navy-900 truncate">{user.full_name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                      </div>
                      <Link
                        to="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <LayoutDashboard className="h-4 w-4 text-royal-600" /> Student Dashboard
                      </Link>
                      <Link
                        to="/bookmarks"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <Bookmark className="h-4 w-4 text-royal-600" /> Saved Notes
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <UserIcon className="h-4 w-4 text-slate-500" /> Profile & Settings
                      </Link>
                      {user.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                        >
                          <ShieldCheck className="h-4 w-4" /> Admin & CMS
                        </Link>
                      )}
                      <div className="mt-1 border-t border-slate-100 pt-1">
                        <button
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" /> Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">Log In</Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">Get Started Free</Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 animate-fade-in">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-blue-50 text-royal-700' : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="border-t border-slate-100 pt-3 mt-2 space-y-1.5">
              {user ? (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-100">
                    Dashboard
                  </Link>
                  <Link to="/bookmarks" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-100">
                    Saved Notes
                  </Link>
                  <Link to="/profile" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-100">
                    Profile & Settings
                  </Link>
                  {user.role === 'admin' && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
                      Admin & CMS
                    </Link>
                  )}
                  <button onClick={handleLogout} className="w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button variant="outline" className="w-full">Log In</Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button variant="primary" className="w-full">Register</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-navy-950 text-slate-300 no-print">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 text-white mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-royal-600">
                  <Scale className="h-4 w-4" />
                </div>
                <span className="text-lg font-bold tracking-tight">Termwise</span>
              </div>
              <p className="text-sm text-slate-400 max-w-md leading-relaxed">
                Online Terms and Conditions Learning Platform empowering students and everyday digital users
                to understand agreements, privacy policies, consumer rights, and lawful next steps.
              </p>
              <p className="mt-4 text-xs text-slate-400 border-l-2 border-royal-600 pl-3 max-w-md">
                Educational Disclaimer: Termwise provides general legal literacy and educational information only.
                It does not constitute personalized legal advice. For specific legal disputes, consult a qualified advocate.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Platform</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/notes" className="hover:text-white transition">Educational Notes</Link></li>
                <li><Link to="/examples" className="hover:text-white transition">Practical Examples</Link></li>
                <li><Link to="/quizzes" className="hover:text-white transition">Interactive Quizzes</Link></li>
                <li><Link to="/flashcards" className="hover:text-white transition">Flashcards</Link></li>
                <li><Link to="/activities" className="hover:text-white transition">Practice Activities</Link></li>
                <li><Link to="/indian-law" className="hover:text-white transition">Indian Legal Awareness</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Information</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/legal/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
                <li><Link to="/legal/terms" className="hover:text-white transition">Terms of Use</Link></li>
                <li><Link to="/legal/disclaimer" className="hover:text-white transition">Legal Disclaimer</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">Contact & Feedback</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} Termwise — Online Terms and Conditions Learning Platform.</p>
            <p>Content last verified: December 29, 2026</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
