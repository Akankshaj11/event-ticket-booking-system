import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";

type StatTone = "primary" | "success" | "warning" | "danger";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: StatTone;
  formatter?: (val: number) => string;
  durationMs?: number;
}

const toneClasses: Record<StatTone, string> = {
  primary:
    "bg-primary-light text-primary dark:bg-[#2b1d54] dark:text-violet-300",
  success:
    "bg-emerald-50 text-success dark:bg-emerald-950/60 dark:text-emerald-300",
  warning:
    "bg-amber-50 text-warning dark:bg-amber-950/60 dark:text-amber-300",
  danger: "bg-rose-50 text-danger dark:bg-rose-950/60 dark:text-rose-300",
};

const prefersReducedMotion = (): boolean => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "primary",
  formatter,
  durationMs = 650,
}: StatCardProps) {
  const target = typeof value === "number" ? value : null;

  const [displayValue, setDisplayValue] = useState<number>(() => {
    if (target === null) return 0;
    if (prefersReducedMotion()) return target;
    return 0;
  });

  const currentValRef = useRef<number>(displayValue);

  useEffect(() => {
    if (target === null) return;

    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => {
        currentValRef.current = target;
        setDisplayValue(target);
      });
      return () => cancelAnimationFrame(id);
    }

    const startVal = currentValRef.current;
    if (startVal === target) return;

    let frameId = 0;
    let startTime: number | null = null;

    const step = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
      }

      const elapsed = timestamp - startTime;
      const progress = durationMs > 0 ? Math.min(elapsed / durationMs, 1) : 1;
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = startVal + (target - startVal) * eased;

      currentValRef.current = nextValue;
      setDisplayValue(progress >= 1 ? target : nextValue);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        currentValRef.current = target;
      }
    };

    frameId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [target, durationMs]);

  const renderedValue =
    target === null
      ? value
      : formatter
        ? formatter(displayValue)
        : Math.round(displayValue);

  return (
    <div className="animate-slide-up rounded-2xl border border-border/90 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-[#17122b]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">{title}</p>
          <p
            data-testid="stat-card-value"
            className="mt-2 truncate text-2xl font-extrabold tracking-tight text-heading tabular-nums sm:text-3xl"
          >
            {renderedValue}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-muted">{subtitle}</p>
          )}
        </div>

        <div className={`shrink-0 rounded-xl p-3 ${toneClasses[tone]}`}>
          <Icon size={22} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
