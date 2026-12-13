import { useId } from "react";
import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export default function Input({
  label,
  error,
  id,
  className = "",
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="w-full space-y-2">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-heading"
        >
          {label}
        </label>
      )}

      <input
        {...props}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={`
          w-full rounded-xl border
          bg-white px-4 py-3
          text-sm text-heading
          outline-none transition
          placeholder:text-slate-400
          dark:bg-[#1f1838] dark:text-slate-100 dark:placeholder:text-slate-500
          focus:ring-2
          ${
            error
              ? "border-danger focus:ring-red-100 dark:focus:ring-rose-900/40"
              : "border-border focus:border-primary focus:ring-primary/10"
          }
          ${className}
        `}
      />

      {error && (
        <p id={`${inputId}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
