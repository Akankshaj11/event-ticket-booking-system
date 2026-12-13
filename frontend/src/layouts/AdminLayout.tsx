import { useState } from "react";
import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  PlusCircle,
  Ticket,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import ThemeToggle from "../components/common/ThemeToggle";
import { useAuth } from "../hooks/useAuth";

const navigation = [
  {
    name: "Dashboard",
    path: "/admin",
    icon: LayoutDashboard,
  },
  {
    name: "Manage Events",
    path: "/admin/events",
    icon: CalendarDays,
  },
  {
    name: "Create Event",
    path: "/admin/events/new",
    icon: PlusCircle,
  },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success("Signed out successfully");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background transition-colors md:flex">
      <aside className="border-b border-border bg-white p-4 transition-colors md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:justify-between md:border-b-0 md:border-r md:p-5 dark:bg-[#130f24]">
        <div>
          <div className="flex items-center justify-between md:mb-8">
            <Link to="/admin" className="group flex items-center gap-3">
              <div className="rounded-xl bg-gradient-to-br from-primary to-accent p-2 text-white shadow-sm shadow-violet-600/20 transition-transform duration-200 group-hover:scale-105">
                <Ticket size={22} aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-bold text-heading">Evently</h2>
                <p className="text-xs font-medium text-primary dark:text-violet-300">
                  Admin Studio
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-2 md:hidden">
              <ThemeToggle />

              <button
                type="button"
                aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((prev) => !prev)}
                className="rounded-lg p-2 text-heading hover:bg-primary-light/50"
              >
                {mobileOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>

          <nav
            className={`${
              mobileOpen ? "mt-4 flex animate-slide-down" : "hidden"
            } flex-col gap-1.5 md:flex`}
          >
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `
                    flex items-center gap-3
                    rounded-xl px-4 py-3
                    text-sm font-medium
                    transition-all duration-200
                    ${
                      isActive
                        ? "bg-gradient-to-r from-primary to-violet-600 text-white shadow-sm shadow-violet-600/20"
                        : "text-muted hover:bg-primary-light/50 hover:text-heading"
                    }
                  `}
                >
                  <Icon size={18} aria-hidden="true" />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div
          className={`${
            mobileOpen ? "mt-4 block animate-fade-in" : "hidden"
          } space-y-2.5 border-t border-border pt-4 md:mt-8 md:block`}
        >
          <div className="hidden md:block">
            <ThemeToggle showLabel className="w-full justify-start" />
          </div>

          {user && (
            <div className="flex items-center gap-2.5 rounded-xl bg-primary-light/40 px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-xs font-bold text-white">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-heading">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-muted">{user.email}</p>
              </div>
            </div>
          )}

          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-primary-light/40 hover:text-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Website
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <LogOut size={16} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 sm:p-6 md:p-8">
        <div className="mx-auto max-w-6xl animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
