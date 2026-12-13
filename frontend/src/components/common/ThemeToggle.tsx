import { Moon, Sun } from "lucide-react";

import { useTheme } from "../../hooks/useTheme";

interface ThemeToggleProps {
  showLabel?: boolean;
  className?: string;
}

export default function ThemeToggle({
  showLabel = false,
  className = "",
}: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold text-heading shadow-2xs transition-all duration-200 hover:border-primary/40 hover:bg-primary-light/40 hover:text-primary active:scale-95 dark:border-[#2e2550] dark:bg-[#1b1533] dark:text-slate-100 dark:hover:border-violet-400/50 dark:hover:bg-[#261e47] dark:hover:text-violet-300 ${className}`}
    >
      {isDark ? (
        <Sun
          size={17}
          className="text-amber-400 transition-transform duration-300"
          aria-hidden="true"
        />
      ) : (
        <Moon
          size={17}
          className="text-primary transition-transform duration-300"
          aria-hidden="true"
        />
      )}

      {showLabel && (
        <span className="text-xs font-semibold">
          {isDark ? "Light Mode" : "Dark Mode"}
        </span>
      )}
    </button>
  );
}
