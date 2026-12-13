import { Link } from "react-router-dom";
import { Home, Ticket } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-60"
      />

      <div className="relative animate-slide-up">
        <div className="mx-auto mb-6 inline-flex rounded-2xl bg-gradient-to-br from-primary to-accent p-4 text-white shadow-lg shadow-violet-600/20">
          <Ticket size={34} aria-hidden="true" />
        </div>

        <h1 className="bg-gradient-to-r from-primary to-accent bg-clip-text text-8xl font-extrabold text-transparent">
          404
        </h1>

        <h2 className="mt-4 text-2xl font-bold text-heading">Page not found</h2>

        <p className="mt-3 max-w-md text-sm text-muted sm:text-base">
          The page you are looking for does not exist or may have moved.
        </p>

        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
        >
          <Home size={16} aria-hidden="true" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}
