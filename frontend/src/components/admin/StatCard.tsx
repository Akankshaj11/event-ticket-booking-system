import type { LucideIcon } from "lucide-react";

type StatTone = "primary" | "success" | "warning" | "danger";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: StatTone;
}

const toneClasses: Record<StatTone, string> = {
  primary: "bg-primary-light text-primary",
  success: "bg-emerald-50 text-success",
  warning: "bg-amber-50 text-warning",
  danger: "bg-red-50 text-danger",
};

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "primary",
}: StatCardProps) {
  return (
    <div className="animate-slide-up rounded-2xl border border-border/90 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">{title}</p>
          <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-heading sm:text-3xl">
            {value}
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
