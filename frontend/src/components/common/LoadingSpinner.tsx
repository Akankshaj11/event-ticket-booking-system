import { LoaderCircle } from "lucide-react";

interface LoadingSpinnerProps {
  message?: string;
}

export default function LoadingSpinner({
  message = "Loading...",
}: LoadingSpinnerProps) {

  return (
    <div
      role="status"
      className="
        flex min-h-40 flex-col
        items-center justify-center gap-3
      "
    >

      <LoaderCircle
        size={32}
        className="animate-spin text-primary"
        aria-hidden="true"
      />

      <p className="text-sm text-muted">
        {message}
      </p>

    </div>
  );

}