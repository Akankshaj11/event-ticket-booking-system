import { Link } from "react-router-dom";

export default function LoginPage() {

  return (
    <div className="
      rounded-2xl border border-border
      bg-white p-8 shadow-sm
    ">

      <h1 className="text-2xl font-bold">
        Welcome back
      </h1>

      <p className="mt-2 text-sm text-muted">
        Sign in to your Evently account.
      </p>

      <p className="my-8 text-sm text-muted">
        Login form will be implemented
        in the authentication phase.
      </p>

      <p className="text-sm">

        Don't have an account?{" "}

        <Link
          to="/register"
          className="font-semibold text-primary"
        >
          Register
        </Link>

      </p>

    </div>
  );

}