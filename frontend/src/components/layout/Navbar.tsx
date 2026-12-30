import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Ticket,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  User as UserIcon,
  Mail,
  ChevronDown,
  IdCard,
  CalendarCheck,
  Bookmark,
} from "lucide-react";
import toast from "react-hot-toast";

import ThemeToggle from "../common/ThemeToggle";
import { useAuth } from "../../hooks/useAuth";

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileProfileOpen, setIsMobileProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isProfileOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProfileOpen]);

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    setIsProfileOpen(false);
    setIsMobileProfileOpen(false);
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
      <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between px-6 sm:px-10 lg:px-16">
        <Link
          to="/"
          className="group flex items-center gap-2.5"
          onClick={() => setIsMenuOpen(false)}
        >
          <div className="rounded-xl bg-linear-to-br from-primary to-accent p-2 text-white shadow-sm shadow-violet-600/20 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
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
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  aria-label="Open account info"
                  aria-expanded={isProfileOpen}
                  aria-controls="account-info-panel"
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  className={`flex items-center gap-2.5 rounded-xl border bg-white px-3 py-1.5 shadow-2xs transition-all hover:border-primary/40 hover:bg-primary-light/30 active:scale-[0.98] dark:bg-[#1b1533] dark:hover:bg-[#241c44] ${
                    isProfileOpen
                      ? "border-primary ring-2 ring-primary/15"
                      : "border-border"
                  }`}
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-linear-to-br from-primary to-accent text-xs font-bold text-white">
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
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`text-muted transition-transform duration-200 ${
                      isProfileOpen ? "rotate-180 text-primary" : ""
                    }`}
                  />
                </button>

                {isProfileOpen && (
                  <div
                    id="account-info-panel"
                    role="region"
                    aria-label="Account information"
                    className="animate-slide-down absolute right-0 z-50 mt-2.5 w-80 overflow-hidden rounded-2xl border border-border bg-white shadow-2xl dark:bg-[#17122b]"
                  >
                    <div className="bg-linear-to-br from-spotlight via-[#231546] to-[#3a1242] p-4 text-white">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-base font-bold text-white ring-1 ring-white/20 backdrop-blur">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-white">
                            {user.name}
                          </p>
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-violet-100 ring-1 ring-white/15">
                            {user.role === "ADMIN" ? (
                              <ShieldCheck size={11} aria-hidden="true" />
                            ) : (
                              <UserIcon size={11} aria-hidden="true" />
                            )}
                            {user.role === "ADMIN" ? "Admin" : "User"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 p-4">
                      <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                        Account Information
                      </p>

                      <dl className="space-y-2.5 rounded-xl border border-border bg-slate-50/70 p-3 text-xs dark:bg-[#120e22]">
                        <div className="flex items-start gap-2.5">
                          <UserIcon
                            size={14}
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 text-primary"
                          />
                          <div className="min-w-0">
                            <dt className="text-[11px] text-muted">Full Name</dt>
                            <dd className="truncate font-semibold text-heading">
                              {user.name}
                            </dd>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <Mail
                            size={14}
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 text-primary"
                          />
                          <div className="min-w-0">
                            <dt className="text-[11px] text-muted">Email</dt>
                            <dd className="break-all font-semibold text-heading">
                              {user.email}
                            </dd>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <ShieldCheck
                            size={14}
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 text-primary"
                          />
                          <div className="min-w-0">
                            <dt className="text-[11px] text-muted">Role</dt>
                            <dd className="font-semibold text-heading">
                              {user.role === "ADMIN"
                                ? "Administrator"
                                : "Standard User"}
                            </dd>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <IdCard
                            size={14}
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 text-primary"
                          />
                          <div className="min-w-0">
                            <dt className="text-[11px] text-muted">
                              Account ID
                            </dt>
                            <dd className="break-all font-mono text-[11px] font-medium text-heading">
                              {user.id}
                            </dd>
                          </div>
                        </div>
                      </dl>

                      <div className="flex flex-col gap-1 border-t border-border pt-3">
                        <Link
                          to="/my-bookings"
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-heading transition-colors hover:bg-primary-light/50 hover:text-primary"
                        >
                          <CalendarCheck size={14} aria-hidden="true" />
                          My Bookings
                        </Link>

                        <Link
                          to="/saved-events"
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-heading transition-colors hover:bg-primary-light/50 hover:text-primary"
                        >
                          <Bookmark size={14} aria-hidden="true" />
                          Saved
                        </Link>

                        {user.role === "ADMIN" && (
                          <Link
                            to="/admin"
                            onClick={() => setIsProfileOpen(false)}
                            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-light/60 dark:text-violet-300"
                          >
                            <ShieldCheck size={14} aria-hidden="true" />
                            Admin Panel
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                )}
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
                className="rounded-xl bg-linear-to-r from-primary to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-600/20 transition-all hover:-translate-y-0.5 hover:from-primary-dark hover:to-violet-700 hover:shadow-md"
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
            <div className="mb-3 overflow-hidden rounded-xl border border-border bg-primary-light/30">
              <button
                type="button"
                aria-expanded={isMobileProfileOpen}
                aria-controls="mobile-account-info-panel"
                onClick={() => setIsMobileProfileOpen((prev) => !prev)}
                className="flex w-full items-center justify-between gap-3 p-3 text-left transition-colors hover:bg-primary-light/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary to-accent text-sm font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-heading">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                </div>
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={`shrink-0 text-muted transition-transform duration-200 ${
                    isMobileProfileOpen ? "rotate-180 text-primary" : ""
                  }`}
                />
              </button>

              {isMobileProfileOpen && (
                <dl
                  id="mobile-account-info-panel"
                  className="space-y-2 border-t border-border bg-white/80 p-3 text-xs dark:bg-[#17122b]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Full Name</dt>
                    <dd className="truncate font-semibold text-heading">
                      {user.name}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Email</dt>
                    <dd className="truncate font-semibold text-heading">
                      {user.email}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Role</dt>
                    <dd className="font-semibold text-heading">
                      {user.role === "ADMIN"
                        ? "Administrator"
                        : "Standard User"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Account ID</dt>
                    <dd className="truncate font-mono text-[11px] font-medium text-heading">
                      {user.id}
                    </dd>
                  </div>
                </dl>
              )}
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
            <>
              <Link
                to="/my-bookings"
                onClick={() => setIsMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-medium text-heading transition-colors hover:bg-primary-light/40 hover:text-primary"
              >
                My Bookings
              </Link>
              <Link
                to="/saved-events"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-heading transition-colors hover:bg-primary-light/40 hover:text-primary"
              >
                <Bookmark size={15} aria-hidden="true" />
                Saved
              </Link>
            </>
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
                  className="block rounded-xl bg-linear-to-r from-primary to-violet-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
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
