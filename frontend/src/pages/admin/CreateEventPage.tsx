import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";

import EventForm from "../../components/admin/EventForm";
import { createEvent } from "../../services/event.service";
import type { CreateEventInput } from "../../types/event.types";
import { getErrorMessage } from "../../utils/getErrorMessage";

export default function CreateEventPage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const handleCreate = async (input: CreateEventInput) => {
    setApiError(null);
    setIsSubmitting(true);

    try {
      const created = await createEvent(input);
      toast.success(`Created "${created.name}"`);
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
          Create Event
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Publish a new upcoming event with ticket pricing and initial seats.
        </p>
      </div>

      <EventForm
        mode="create"
        isSubmitting={isSubmitting}
        apiError={apiError}
        onSubmit={handleCreate}
      />
    </div>
  );
}
