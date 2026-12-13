import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Ticket,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import toast from "react-hot-toast";

import ThemeToggle from "../common/ThemeToggle";
import { useAuth } from "../../hooks/useAuth";

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    toast.success("Signed out successfully");
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
      isActive
        ? "bg-primary-light font-semibold text-primary shadow-2xs dark:text-violet-300"
        : "text-muted hover:bg-primary-light/50 hover:text-heading"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-white/85 backdrop-blur-md transition-colors dark:bg-[#130f24]/85">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex items-center gap-2.5"
          onClick={() => setIsMenuOpen(false)}
        >
          <div className="rounded-xl bg-gradient-to-br from-primary to-accent p-2 text-white shadow-sm shadow-violet-600/20 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
            <Ticket size={21} aria-hidden="true" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-heading">
            Evently
          </span>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Explore Events
          </NavLink>

          {isAuthenticated && (
            <NavLink to="/my-bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
          )}

          {user?.role === "ADMIN" && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} aria-hidden="true" />
                Admin Panel
              </span>
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />

          {isAuthenticated && user ? (
            <>
              <div className="flex items-center gap-2.5 rounded-xl border border-border bg-white px-3 py-1.5 shadow-2xs dark:bg-[#1b1533]">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-xs font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="text-left leading-tight">
                  <p className="max-w-36 truncate text-xs font-semibold text-heading">
                    {user.name}
                  </p>
                  {user.role === "ADMIN" && (
                    <p className="text-[10px] font-semibold tracking-wide text-primary uppercase dark:text-violet-300">
                      Admin
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3.5 py-2 text-sm font-semibold text-heading transition-all hover:border-rose-200 hover:bg-rose-50/70 hover:text-accent active:scale-[0.98] dark:bg-[#1b1533] dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40"
              >
                <LogOut size={15} aria-hidden="true" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-heading transition-colors hover:bg-primary-light/50 hover:text-primary"
              >
                Login
              </Link>

              <Link
                to="/register"
                className="rounded-xl bg-gradient-to-r from-primary to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/20 transition-all hover:-translate-y-0.5 hover:from-primary-dark hover:to-violet-700 hover:shadow-md"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />

          <button
            type="button"
            aria-label={isMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className="rounded-lg p-2 text-heading transition-colors hover:bg-primary-light/50"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <nav className="animate-slide-down space-y-2 border-t border-border bg-white px-6 py-5 md:hidden dark:bg-[#130f24]">
          {isAuthenticated && user && (
            <div className="mb-3 flex items-center gap-3 rounded-xl border border-border bg-primary-light/30 p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-sm font-bold text-white">
                <UserIcon size={18} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-heading">
                  {user.name}
                </p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
            </div>
          )}

          <Link
            to="/"
            onClick={() => setIsMenuOpen(false)}
            className="block rounded-xl px-3 py-2 text-sm font-medium text-heading transition-colors hover:bg-primary-light/40 hover:text-primary"
          >
            Explore Events
          </Link>

          {isAuthenticated && (
            <Link
              to="/my-bookings"
              onClick={() => setIsMenuOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-medium text-heading transition-colors hover:bg-primary-light/40 hover:text-primary"
            >
              My Bookings
            </Link>
          )}

          {user?.role === "ADMIN" && (
            <Link
              to="/admin"
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-primary hover:bg-primary-light/60 dark:text-violet-300"
            >
              <ShieldCheck size={16} aria-hidden="true" />
              Admin Panel
            </Link>
          )}

          <div className="border-t border-border pt-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-heading hover:bg-rose-50 hover:text-accent dark:bg-[#1b1533]"
              >
                <LogOut size={16} aria-hidden="true" />
                Logout
              </button>
            ) : (
              <div className="flex flex-col gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-xl border border-border px-4 py-2.5 text-center text-sm font-semibold text-heading"
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-xl bg-gradient-to-r from-primary to-violet-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
