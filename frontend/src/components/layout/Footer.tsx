import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-white transition-colors dark:bg-[#130f24]">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row sm:px-10 lg:px-16">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-linear-to-br from-primary to-accent p-1.5 text-white">
            <Ticket size={16} aria-hidden="true" />
          </div>
          <span className="font-bold text-heading">Evently</span>
          <span className="hidden text-xs text-muted sm:inline">
            — Discover. Book. Experience.
          </span>
        </div>

        <div className="flex items-center gap-6 text-sm text-muted">
          <Link to="/" className="transition-colors hover:text-primary">
            Explore Events
          </Link>
          <Link
            to="/my-bookings"
            className="transition-colors hover:text-primary"
          >
            My Bookings
          </Link>
          <span className="text-slate-300">|</span>
          <p>© {new Date().getFullYear()} Evently</p>
        </div>
      </div>
    </footer>
  );
}
