import { Link } from "react-router-dom";

export default function RegisterPage() {

  return (
    <div className="
      rounded-2xl border border-border
      bg-white p-8 shadow-sm
    ">

      <h1 className="text-2xl font-bold">
        Create your account
      </h1>

      <p className="mt-2 text-sm text-muted">
        Start discovering amazing events.
      </p>

      <p className="my-8 text-sm text-muted">
        Registration form will be implemented
        in the authentication phase.
      </p>

      <p className="text-sm">

        Already have an account?{" "}

        <Link
          to="/login"
          className="font-semibold text-primary"
        >
          Sign in
        </Link>

      </p>

    </div>
  );

}