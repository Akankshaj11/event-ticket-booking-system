import type { ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "ghost";

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  loadingText?: string;
}

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-dark",

  secondary:
    "border border-border bg-white text-heading hover:bg-slate-50",

  danger:
    "bg-danger text-white hover:bg-red-700",

  ghost:
    "text-muted hover:bg-slate-100 hover:text-heading",
};

export default function Button({
  children,
  variant = "primary",
  isLoading = false,
  loadingText = "Please wait...",
  disabled = false,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={`
        inline-flex items-center justify-center
        gap-2 rounded-xl px-5 py-3
        text-sm font-semibold
        transition-colors duration-200
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-primary
        disabled:opacity-50
        ${variants[variant]}
        ${className}
      `}
    >
      {isLoading ? (
        <>
          <LoaderCircle
            size={18}
            className="animate-spin"
            aria-hidden="true"
          />

          {loadingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}