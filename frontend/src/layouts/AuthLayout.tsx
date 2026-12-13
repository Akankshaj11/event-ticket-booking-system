import {
  Link,
  Outlet,
} from "react-router-dom";

import { Ticket } from "lucide-react";

export default function AuthLayout() {

  return (
    <div className="
      flex min-h-screen flex-col
      bg-background
    ">

      <header className="px-6 py-6">

        <Link
          to="/"
          className="inline-flex items-center gap-2"
        >

          <div className="
            rounded-xl bg-primary
            p-2 text-white
          ">
            <Ticket size={22} />
          </div>

          <span className="text-xl font-bold">
            Evently
          </span>

        </Link>

      </header>

      <main className="
        flex flex-1 items-center
        justify-center px-4 py-10
      ">

        <div className="w-full max-w-md">
          <Outlet />
        </div>

      </main>

    </div>
  );

}