import { useState } from "react";

import {
  Link,
  NavLink,
} from "react-router-dom";

import {
  Ticket,
  Menu,
  X,
} from "lucide-react";

export default function Navbar() {

  const [isMenuOpen, setIsMenuOpen] =
    useState(false);

  return (
    <header className="
      sticky top-0 z-50
      border-b border-border
      bg-white/95 backdrop-blur
    ">

      <div className="
        mx-auto flex h-18 max-w-7xl
        items-center justify-between px-4
        sm:px-6 lg:px-8
      ">

        <Link
          to="/"
          className="flex items-center gap-2"
        >

          <div className="
            rounded-xl bg-primary p-2
            text-white
          ">
            <Ticket size={22} />
          </div>

          <span className="
            text-xl font-bold tracking-tight
          ">
            Evently
          </span>

        </Link>

        <nav className="
          hidden items-center gap-8 md:flex
        ">

          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive
                ? "font-semibold text-primary"
                : "text-sm text-muted hover:text-primary"
            }
          >
            Explore Events
          </NavLink>

          <NavLink
            to="/my-bookings"
            className={({ isActive }) =>
              isActive
                ? "font-semibold text-primary"
                : "text-sm text-muted hover:text-primary"
            }
          >
            My Bookings
          </NavLink>

        </nav>

        <div className="
          hidden items-center gap-3 md:flex
        ">

          <Link
            to="/login"
            className="
              rounded-xl px-4 py-2.5
              text-sm font-semibold
              hover:bg-slate-100
            "
          >
            Login
          </Link>

          <Link
            to="/register"
            className="
              rounded-xl bg-primary
              px-5 py-2.5 text-sm
              font-semibold text-white
              hover:bg-primary-dark
            "
          >
            Get Started
          </Link>

        </div>

        <button
          type="button"
          aria-label={
            isMenuOpen
              ? "Close navigation"
              : "Open navigation"
          }
          aria-expanded={isMenuOpen}
          onClick={() =>
            setIsMenuOpen(!isMenuOpen)
          }
          className="rounded-lg p-2 md:hidden"
        >

          {isMenuOpen
            ? <X size={24} />
            : <Menu size={24} />
          }

        </button>

      </div>

      {isMenuOpen && (

        <nav className="
          space-y-4 border-t border-border
          bg-white px-6 py-5 md:hidden
        ">

          <Link
            to="/"
            onClick={() => setIsMenuOpen(false)}
            className="block"
          >
            Explore Events
          </Link>

          <Link
            to="/my-bookings"
            onClick={() => setIsMenuOpen(false)}
            className="block"
          >
            My Bookings
          </Link>

          <Link
            to="/login"
            onClick={() => setIsMenuOpen(false)}
            className="block"
          >
            Login
          </Link>

          <Link
            to="/register"
            onClick={() => setIsMenuOpen(false)}
            className="
              block rounded-xl bg-primary
              px-4 py-3 text-center text-white
            "
          >
            Get Started
          </Link>

        </nav>

      )}

    </header>
  );

}