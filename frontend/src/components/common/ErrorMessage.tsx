import { AlertCircle } from "lucide-react";

interface ErrorMessageProps {
  message: string;
}

export default function ErrorMessage({
  message,
}: ErrorMessageProps) {

  return (
    <div
      role="alert"
      className="
        flex items-start gap-3
        rounded-xl border border-red-200
        bg-red-50 p-4 text-sm text-danger
      "
    >

      <AlertCircle
        size={20}
        className="shrink-0"
      />

      <p>{message}</p>

    </div>
  );

}