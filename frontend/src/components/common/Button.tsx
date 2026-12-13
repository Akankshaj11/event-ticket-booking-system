import type { ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  loadingText?: string;
}

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-primary to-violet-600 text-white shadow-sm shadow-violet-600/20 hover:from-primary-dark hover:to-violet-700 hover:shadow-md hover:shadow-violet-600/25",

  secondary:
    "border border-border bg-white text-heading hover:border-violet-200 hover:bg-slate-50 dark:bg-[#1f1838] dark:text-slate-100 dark:hover:border-violet-500/40 dark:hover:bg-[#2a214a]",

  danger:
    "bg-danger text-white shadow-sm shadow-rose-500/20 hover:bg-accent-dark",

  ghost:
    "text-muted hover:bg-primary-light/60 hover:text-primary",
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
        transition-all duration-200
        active:scale-[0.98]
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-primary
        disabled:opacity-50 disabled:active:scale-100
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
