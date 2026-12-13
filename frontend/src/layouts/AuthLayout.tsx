import { Link, Outlet } from "react-router-dom";
import { Ticket } from "lucide-react";

import ThemeToggle from "../components/common/ThemeToggle";

export default function AuthLayout() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background transition-colors">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/3 h-96 w-[38rem] -translate-x-1/2 rounded-full bg-violet-500/15 blur-3xl animate-float-slow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-1/4 h-80 w-[30rem] rounded-full bg-rose-500/12 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6">
        <Link to="/" className="group inline-flex items-center gap-2.5">
          <div className="rounded-xl bg-gradient-to-br from-primary to-accent p-2 text-white shadow-sm shadow-violet-600/20 transition-transform duration-200 group-hover:scale-105">
            <Ticket size={22} aria-hidden="true" />
          </div>
          <span className="text-xl font-bold tracking-tight text-heading">
            Evently
          </span>
        </Link>

        <ThemeToggle />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
