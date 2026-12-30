import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, Sparkles, UserPlus } from "lucide-react";
import toast from "react-hot-toast";

import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage";
import Input from "../components/common/Input";
import { useAuth } from "../hooks/useAuth";
import type { UserRole } from "../types/auth.types";
import { getErrorMessage } from "../utils/getErrorMessage";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("USER");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasMinLength = password.length >= 8;
  const passwordsMatch =
    confirmPassword.length > 0 && confirmPassword === password;

  const clearFieldError = (field: keyof FieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): boolean => {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      errors.name = "Name must contain at least 2 characters";
    } else if (trimmedName.length > 100) {
      errors.name = "Name is too long";
    }

    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address";
    }

    if (password.length < 8) {
      errors.password = "Password must contain at least 8 characters";
    } else if (new TextEncoder().encode(password).length > 72) {
      errors.password = "Password must not exceed 72 bytes";
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match";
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
      const signedInUser = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });

      toast.success(`Welcome to Evently, ${signedInUser.name}!`);
      navigate(signedInUser.role === "ADMIN" ? "/admin" : "/", {
        replace: true,
      });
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
          Instant Dashboard Access
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-heading">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Sign up in seconds and go straight to discovering live events.
        </p>
      </div>

      {apiError && (
        <div className="mb-5">
          <ErrorMessage message={apiError} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Full name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Priya Nair"
          value={name}
          error={fieldErrors.name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
        />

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
            clearFieldError("email");
          }}
        />

        <div className="w-full space-y-2">
          <label
            htmlFor="role"
            className="block text-sm font-medium text-heading"
          >
            Role
          </label>
          <select
            id="role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-heading outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 dark:bg-[#1f1838] dark:text-slate-100"
          >
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
          </select>
          {role === "ADMIN" && (
            <p className="text-xs text-muted">
              Only authorized administrator emails can register as Admin.
            </p>
          )}
        </div>

        <div className="relative">
          <Input
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={password}
            error={fieldErrors.password}
            className="pr-11"
            onChange={(e) => {
              setPassword(e.target.value);
              clearFieldError("password");
            }}
          />

          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-9.5 rounded-lg p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-heading"
          >
            {showPassword ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>

        <Input
          label="Confirm password"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          error={fieldErrors.confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            clearFieldError("confirmPassword");
          }}
        />

        {/* Live Password Guidance */}
        <div className="flex flex-wrap gap-3 pt-0.5 text-xs">
          <span
            className={`inline-flex items-center gap-1 transition-colors ${
              hasMinLength ? "font-medium text-success" : "text-muted"
            }`}
          >
            <Check size={13} aria-hidden="true" />
            At least 8 characters
          </span>
          <span
            className={`inline-flex items-center gap-1 transition-colors ${
              passwordsMatch ? "font-medium text-success" : "text-muted"
            }`}
          >
            <Check size={13} aria-hidden="true" />
            Passwords match
          </span>
        </div>

        <Button
          type="submit"
          isLoading={isSubmitting}
          loadingText="Creating account..."
          className="mt-2 w-full"
        >
          <UserPlus size={18} aria-hidden="true" />
          Create Account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-primary transition-colors hover:text-primary-dark"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
