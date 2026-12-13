import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";

import EventForm from "../../components/admin/EventForm";
import EmptyState from "../../components/common/EmptyState";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { getUpcomingEvents, updateEvent } from "../../services/event.service";
import type { Event, UpdateEventInput } from "../../types/event.types";
import { getErrorMessage } from "../../utils/getErrorMessage";

export default function EditEventPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState<Event | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadEvent = async () => {
      setIsLoading(true);
      setLoadError(null);

      try {
        const events = await getUpcomingEvents();
        const found = events.find((item) => item.id === id) ?? null;

        if (isMounted) {
          setEvent(found);
        }
      } catch (err) {
        if (isMounted) {
          setLoadError(getErrorMessage(err));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadEvent();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleUpdate = async (input: UpdateEventInput) => {
    if (!id) return;
    setApiError(null);
    setIsSubmitting(true);

    try {
      const updated = await updateEvent(id, input);
      toast.success(`Updated "${updated.name}"`);
      navigate("/admin/events");
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Manage Events
        </Link>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-heading">
          Edit Event
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Update event details, schedule, or ticket pricing.
        </p>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading event details..." />
      ) : loadError ? (
        <ErrorMessage message={loadError} />
      ) : !event ? (
        <EmptyState
          title="Event not found"
          description="The requested event may have already passed or been deleted."
        />
      ) : (
        <EventForm
          mode="edit"
          initialEvent={event}
          isSubmitting={isSubmitting}
          apiError={apiError}
          onSubmit={handleUpdate}
        />
      )}
    </div>
  );
}
