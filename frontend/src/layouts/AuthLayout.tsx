import { Link, Outlet } from "react-router-dom";
import { Ticket } from "lucide-react";

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-primary-light/40 via-background to-background">
      <header className="mx-auto w-full max-w-7xl px-6 py-6">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <div className="rounded-xl bg-primary p-2 text-white shadow-xs">
            <Ticket size={22} aria-hidden="true" />
          </div>
          <span className="text-xl font-bold tracking-tight text-heading">
            Evently
          </span>
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
