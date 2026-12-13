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
    <div className="min-h-screen bg-background md:flex">
      <aside className="border-b border-border bg-white p-4 md:flex md:min-h-screen md:w-64 md:shrink-0 md:flex-col md:justify-between md:border-b-0 md:border-r md:p-5">
        <div>
          <div className="flex items-center justify-between md:mb-8">
            <Link to="/admin" className="flex items-center gap-3">
              <div className="rounded-xl bg-primary p-2 text-white shadow-xs">
                <Ticket size={22} aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-bold text-heading">Evently</h2>
                <p className="text-xs text-muted">Admin Panel</p>
              </div>
            </Link>

            <button
              type="button"
              aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="rounded-lg p-2 text-heading hover:bg-slate-100 md:hidden"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          <nav
            className={`${
              mobileOpen ? "mt-4 flex" : "hidden"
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
                    transition-colors
                    ${
                      isActive
                        ? "bg-primary-light font-semibold text-primary"
                        : "text-muted hover:bg-slate-100 hover:text-heading"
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
            mobileOpen ? "mt-4 block" : "hidden"
          } space-y-3 border-t border-border pt-4 md:mt-8 md:block`}
        >
          {user && (
            <div className="rounded-xl bg-slate-50 px-3 py-2.5">
              <p className="truncate text-xs font-semibold text-heading">
                {user.name}
              </p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          )}

          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-slate-100 hover:text-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Website
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-red-50"
          >
            <LogOut size={16} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 sm:p-6 md:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
