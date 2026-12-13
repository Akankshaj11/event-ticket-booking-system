import EmptyState from
  "../components/common/EmptyState";

export default function MyBookingsPage() {

  return (
    <section className="
      mx-auto max-w-7xl px-6 py-12
    ">

      <h1 className="text-3xl font-bold">
        My Bookings
      </h1>

      <p className="mt-2 text-muted">
        View and manage your event bookings.
      </p>

      <div className="mt-8">

        <EmptyState
          title="Booking page under development"
          description="Your confirmed and cancelled bookings will appear here once authentication and booking integration are implemented."
        />

      </div>

    </section>
  );

}