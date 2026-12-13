import {
  useEffect,
  useState,
} from "react";

import {
  CalendarDays,
  CheckCircle2,
  XCircle,
  LoaderCircle,
} from "lucide-react";

import { Link } from "react-router-dom";

import api from "../services/api";

import type {
  HealthResponse,
} from "../../types/api.types";

type ConnectionStatus =
  | "checking"
  | "connected"
  | "disconnected";

export default function HomePage() {

  const [status, setStatus] =
    useState<ConnectionStatus>("checking");

  useEffect(() => {

    const controller = new AbortController();

    const checkBackend = async () => {

      try {

        const response =
          await api.get<HealthResponse>(
            "/health",
            {
              signal: controller.signal,
            }
          );

        if (!controller.signal.aborted) {
          setStatus(
            response.data.success &&
            response.data.database === "connected"
              ? "connected"
              : "disconnected"
          );
        }

      } catch {

        if (!controller.signal.aborted) {
          setStatus("disconnected");
        }

      }

    };

    void checkBackend();

    return () => {
      controller.abort();
    };

  }, []);

  return (
    <section className="
      mx-auto max-w-7xl px-6
      py-20 text-center sm:py-28
    ">

      <div className="
        mx-auto mb-6 flex w-fit
        items-center gap-2 rounded-full
        bg-primary-light px-4 py-2
        text-sm font-medium text-primary
      ">

        <CalendarDays size={16} />

        Discover. Book. Experience.

      </div>

      <h1 className="
        mx-auto max-w-4xl text-4xl
        font-bold tracking-tight
        sm:text-6xl
      ">

        Your next experience

        <span className="text-primary">
          {" "}starts here.
        </span>

      </h1>

      <p className="
        mx-auto mt-6 max-w-xl
        text-base leading-relaxed
        text-muted sm:text-lg
      ">

        Discover exciting events, reserve your
        tickets and manage all your bookings
        in one place.

      </p>

      <div className="
        mt-8 flex flex-wrap
        justify-center gap-4
      ">

        <Link
          to="/register"
          className="
            rounded-xl bg-primary
            px-6 py-3 font-semibold
            text-white hover:bg-primary-dark
          "
        >
          Get Started
        </Link>

        <Link
          to="/login"
          className="
            rounded-xl border border-border
            bg-white px-6 py-3 font-semibold
          "
        >
          Sign In
        </Link>

      </div>

      {/* Temporary development status */}

      {import.meta.env.DEV && (

        <div className="
          mx-auto mt-12 max-w-md
          rounded-2xl border border-border
          bg-white p-5 text-left shadow-sm
        ">

          <h2 className="font-semibold">
            Backend Connection Status
          </h2>

          <div className="
            mt-4 flex items-center gap-3
          ">

            {status === "checking" && (
              <>
                <LoaderCircle
                  className="animate-spin text-primary"
                  size={20}
                />

                <span>Checking connection...</span>
              </>
            )}

            {status === "connected" && (
              <>
                <CheckCircle2
                  className="text-success"
                  size={20}
                />

                <span className="text-success">
                  Backend and MongoDB connected
                </span>
              </>
            )}

            {status === "disconnected" && (
              <>
                <XCircle
                  className="text-danger"
                  size={20}
                />

                <span className="text-danger">
                  Unable to connect to backend
                </span>
              </>
            )}

          </div>

        </div>

      )}

    </section>
  );

}