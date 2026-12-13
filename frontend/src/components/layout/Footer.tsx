import { Ticket } from "lucide-react";

export default function Footer() {

  return (
    <footer className="
      border-t border-border bg-white
    ">

      <div className="
        mx-auto flex max-w-7xl flex-col
        items-center justify-between gap-4
        px-6 py-8 sm:flex-row
      ">

        <div className="flex items-center gap-2">

          <Ticket
            size={22}
            className="text-primary"
          />

          <span className="font-bold">
            Evently
          </span>

        </div>

        <p className="text-sm text-muted">
          © {new Date().getFullYear()} Evently.
          All rights reserved.
        </p>

      </div>

    </footer>
  );

}