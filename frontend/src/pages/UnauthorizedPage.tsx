import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft, Home } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16 text-center">
      <div className="mb-6 rounded-2xl bg-red-50 p-4 text-danger ring-1 ring-red-100">
        <ShieldAlert size={40} aria-hidden="true" />
      </div>

      <p className="text-sm font-semibold tracking-wider text-danger uppercase">
        403 — Access Denied
      </p>

      <h1 className="mt-2 text-3xl font-bold tracking-tight text-heading sm:text-4xl">
        Administrator access required
      </h1>

      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">
        You do not have permission to view this page. If you believe this is a
        mistake, sign in with an administrator account.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          <Home size={16} aria-hidden="true" />
          Back to Home
        </Link>

        <Link
          to="/my-bookings"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-5 py-3 text-sm font-semibold text-heading transition-colors hover:bg-slate-50"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          My Bookings
        </Link>
      </div>
    </div>
  );
}
