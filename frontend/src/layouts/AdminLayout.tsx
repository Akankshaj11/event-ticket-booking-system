import {
  NavLink,
  Outlet,
  Link,
} from "react-router-dom";

import {
  LayoutDashboard,
  CalendarDays,
  PlusCircle,
  Ticket,
  ArrowLeft,
} from "lucide-react";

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

  return (
    <div className="
      min-h-screen bg-background
      md:flex
    ">

      <aside className="
        border-b border-border bg-white
        p-5 md:min-h-screen md:w-64
        md:shrink-0 md:border-b-0
        md:border-r
      ">

        <div className="
          mb-8 flex items-center gap-3
        ">

          <div className="
            rounded-xl bg-primary
            p-2 text-white
          ">
            <Ticket size={24} />
          </div>

          <div>

            <h2 className="font-bold">
              Evently
            </h2>

            <p className="text-xs text-muted">
              Admin Panel
            </p>

          </div>

        </div>

        <nav className="
          flex flex-wrap gap-2
          md:flex-col
        ">

          {navigation.map((item) => {

            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end
                className={({ isActive }) => `
                  flex items-center gap-3
                  rounded-xl px-4 py-3
                  text-sm font-medium
                  transition-colors
                  ${
                    isActive
                      ? "bg-primary-light text-primary"
                      : "text-muted hover:bg-slate-100"
                  }
                `}
              >

                <Icon size={19} />

                {item.name}

              </NavLink>
            );

          })}

        </nav>

        <Link
          to="/"
          className="
            mt-8 flex items-center gap-2
            text-sm text-muted
            hover:text-primary
          "
        >

          <ArrowLeft size={18} />

          Back to Website

        </Link>

      </aside>

      <main className="
        min-w-0 flex-1 p-5
        md:p-8
      ">

        <Outlet />

      </main>

    </div>
  );

}