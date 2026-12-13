import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft, Home } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-6 py-16 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-60"
      />

      <div className="relative animate-slide-up flex flex-col items-center">
        <div className="mb-6 rounded-2xl bg-accent-light p-4 text-accent ring-1 ring-rose-200">
          <ShieldAlert size={40} aria-hidden="true" />
        </div>

        <p className="text-sm font-semibold tracking-wider text-accent uppercase">
          403 — Access Denied
        </p>

        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-heading sm:text-4xl">
          Administrator access required
        </h1>

        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">
          You do not have permission to view this page. If you believe this is
          a mistake, sign in with an administrator account.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-5 py-3 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
          >
            <Home size={16} aria-hidden="true" />
            Back to Home
          </Link>

          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-5 py-3 text-sm font-semibold text-heading transition-colors hover:bg-slate-50 dark:bg-[#17122b] dark:hover:bg-[#221a3e]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            My Bookings
          </Link>
        </div>
      </div>
    </div>
  );
}
