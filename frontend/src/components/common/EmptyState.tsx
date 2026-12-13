import { CalendarDays } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
}

export default function EmptyState({
  title,
  description,
}: EmptyStateProps) {

  return (
    <div className="
      flex flex-col items-center
      justify-center rounded-2xl
      border border-dashed border-border
      bg-white px-6 py-16 text-center
    ">

      <div className="
        mb-5 rounded-full
        bg-primary-light p-4
      ">

        <CalendarDays
          size={32}
          className="text-primary"
        />

      </div>

      <h2 className="text-lg font-semibold">
        {title}
      </h2>

      <p className="mt-2 max-w-md text-sm text-muted">
        {description}
      </p>

    </div>
  );

}