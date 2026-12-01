import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Menu, X, LogOut, LayoutDashboard, Wrench, ShieldAlert, Tag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const { user, config, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const settings = config?.settings || {};
  const brandName = settings.brandName || 'PDI 360 points';
  const promo = settings.promoBanner;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const portalTarget = user?.role === 'Admin'
    ? { to: '/admin', label: 'Switch to Admin Panel', icon: ShieldAlert }
    : user?.role === 'Inspector'
      ? { to: '/inspector', label: 'Inspector Desk', icon: Wrench }
      : { to: '/dashboard', label: 'Customer Portal', icon: LayoutDashboard };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About Us' },
    { to: '/services', label: 'Services' },
    { to: '/packages', label: 'Packages' },
    { to: '/track', label: 'Track Booking' },
    { to: '/contact', label: 'Contact' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="no-print sticky top-0 z-40">
      {/* Live Admin-Controlled Promo Announcement Strip */}
      {promo?.isActive && promo?.text && (
        <div className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 text-white text-xs py-2 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2 text-center">
            {promo.badge && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/80 text-amber-300 font-bold uppercase tracking-wider text-[10px]">
                <Tag className="w-3 h-3" /> {promo.badge}
              </span>
            )}
            <span className="font-medium">{promo.text}</span>
            {promo.ctaLabel && (
              <Link
                to={promo.ctaLink || '/book'}
                className="underline font-bold hover:text-slate-950 ml-1"
              >
                {promo.ctaLabel} →
              </Link>
            )}
          </div>
        </div>
      )}

      <header className="bg-slate-950/95 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt={brandName}
              className="h-11 w-auto object-contain rounded-md bg-black p-0.5"
            />
            <span className="hidden xl:inline-block text-[10px] uppercase tracking-widest px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
              360° Certified
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`text-sm font-medium transition-colors ${isActive(item.to) ? 'text-orange-400' : 'text-slate-300 hover:text-white'
                  }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <Link
              to="/book"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white shadow-sm transition-colors"
            >
              Book Inspection
            </Link>

            {user ? (
              <>
                <Link
                  to={portalTarget.to}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${user.role === 'Admin'
                    ? 'bg-sky-600 hover:bg-sky-700 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                    }`}
                >
                  <portalTarget.icon className="w-4 h-4" />
                  {portalTarget.label}
                </Link>
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="px-3.5 py-2 text-sm font-medium text-slate-300 hover:text-white">
                  Client Login
                </Link>
                <Link
                  to="/signup"
                  className="px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-700 text-slate-200 hover:bg-slate-800"
                >
                  Sign Up
                </Link>
                <Link
                  to="/admin"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white"
                >
                  <ShieldAlert className="w-3.5 h-3.5" /> Admin Panel
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden bg-slate-900 border-t border-slate-800 px-4 py-4 space-y-2">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/book"
              onClick={() => setMobileOpen(false)}
              className="block text-center px-3 py-2.5 rounded-lg text-sm font-semibold bg-orange-500 text-white"
            >
              Book Inspection
            </Link>
            {user ? (
              <div className="flex gap-2 pt-2 border-t border-slate-800">
                <Link
                  to={portalTarget.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg text-sm font-medium bg-sky-600 text-white"
                >
                  {portalTarget.label}
                </Link>
                <button
                  onClick={() => { setMobileOpen(false); handleLogout(); }}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500/15 text-red-400"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex gap-2 pt-2 border-t border-slate-800">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-lg bg-slate-800 text-slate-200 text-sm">
                  Login
                </Link>
                <Link to="/signup" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-lg border border-slate-700 text-slate-200 text-sm">
                  Sign Up
                </Link>
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold">
                  Admin
                </Link>
              </div>
            )}
          </div>
        )}
      </header>
    </div>
  );
}

export default Navbar;
