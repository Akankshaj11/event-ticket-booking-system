import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage";
import Input from "../components/common/Input";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/getErrorMessage";

interface LocationState {
  from?: {
    pathname?: string;
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address";
    }

    if (!password) {
      errors.password = "Password is required";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setApiError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
      });

      toast.success(`Welcome back, ${loggedInUser.name}!`);

      const state = location.state as LocationState | null;
      const fromPath = state?.from?.pathname;
      const safeFrom =
        fromPath && fromPath !== "/login" && fromPath !== "/register"
          ? fromPath
          : null;

      const destination =
        safeFrom ?? (loggedInUser.role === "ADMIN" ? "/admin" : "/");

      navigate(destination, { replace: true });
    } catch (error) {
      setApiError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="animate-slide-up rounded-2xl border border-border/80 bg-white/95 p-6 shadow-lg shadow-slate-200/50 backdrop-blur sm:p-8 dark:bg-[#17122b]/95 dark:shadow-none">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
          <Sparkles size={13} aria-hidden="true" />
          Evently Account
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-heading">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Sign in to explore upcoming events and manage your bookings.
        </p>
      </div>

      {apiError && (
        <div className="mb-5 animate-fade-in">
          <ErrorMessage message={apiError} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          error={fieldErrors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }
          }}
        />

        <div className="relative">
          <Input
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            error={fieldErrors.password}
            className="pr-11"
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
          />

          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-[38px] rounded-lg p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-heading"
          >
            {showPassword ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>

        <Button
          type="submit"
          isLoading={isSubmitting}
          loadingText="Signing in..."
          className="w-full"
        >
          <LogIn size={18} aria-hidden="true" />
          Sign In
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Don&apos;t have an account?{" "}
        <Link
          to="/register"
          className="font-semibold text-primary transition-colors hover:text-primary-dark"
        >
          Register
        </Link>
      </p>
    </div>
  );
}
