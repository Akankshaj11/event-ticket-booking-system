import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Save } from "lucide-react";

import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import Input from "../common/Input";
import type {
  CreateEventInput,
  Event,
  UpdateEventInput,
} from "../../types/event.types";

interface BaseEventFormProps {
  isSubmitting: boolean;
  apiError: string | null;
}

interface CreateEventFormProps extends BaseEventFormProps {
  mode: "create";
  initialEvent?: undefined;
  onSubmit: (data: CreateEventInput) => Promise<void> | void;
}

interface EditEventFormProps extends BaseEventFormProps {
  mode: "edit";
  initialEvent: Event;
  onSubmit: (data: UpdateEventInput) => Promise<void> | void;
}

type EventFormProps = CreateEventFormProps | EditEventFormProps;

interface FieldErrors {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  eventDate?: string;
  ticketPrice?: string;
  seatsAvailable?: string;
}

const toLocalDateTimeInput = (isoString: string): string => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n: number) => String(n).padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());

  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

export default function EventForm(props: EventFormProps) {
  const { mode, isSubmitting, apiError } = props;
  const initial = mode === "edit" ? props.initialEvent : undefined;

  const [eventCode, setEventCode] = useState(initial?.eventCode ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [venue, setVenue] = useState(initial?.venue ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [eventDate, setEventDate] = useState(
    initial?.eventDate ? toLocalDateTimeInput(initial.eventDate) : ""
  );
  const [ticketPrice, setTicketPrice] = useState(
    initial ? String(initial.ticketPrice) : "0"
  );
  const [seatsAvailable, setSeatsAvailable] = useState("100");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const clearError = (field: keyof FieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): boolean => {
    const errors: FieldErrors = {};
    const trimmedCode = eventCode.trim();
    const trimmedName = name.trim();
    const trimmedVenue = venue.trim();
    const trimmedCategory = category.trim();

    if (!trimmedCode) {
      errors.eventCode = "Event code is required";
    } else if (trimmedCode.length > 50) {
      errors.eventCode = "Event code is too long";
    }

    if (!trimmedName) {
      errors.name = "Event name is required";
    } else if (trimmedName.length > 150) {
      errors.name = "Event name is too long";
    }

    if (!trimmedVenue) {
      errors.venue = "Venue is required";
    } else if (trimmedVenue.length > 200) {
      errors.venue = "Venue is too long";
    }

    if (!trimmedCategory) {
      errors.category = "Category is required";
    } else if (trimmedCategory.length > 100) {
      errors.category = "Category is too long";
    }

    if (!eventDate || Number.isNaN(new Date(eventDate).getTime())) {
      errors.eventDate = "Valid event date and time is required";
    }

    const priceNum = Number(ticketPrice);
    if (
      ticketPrice.trim() === "" ||
      Number.isNaN(priceNum) ||
      priceNum < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(ticketPrice.trim())
    ) {
      errors.ticketPrice =
        "Enter a non-negative price with up to 2 decimal places";
    }

    if (mode === "create") {
      const seatsNum = Number(seatsAvailable);
      if (
        seatsAvailable.trim() === "" ||
        !Number.isInteger(seatsNum) ||
        seatsNum < 0
      ) {
        errors.seatsAvailable =
          "Available seats must be a whole number (0 or more)";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    const isoDate = new Date(eventDate).toISOString();
    const formattedCode = eventCode.trim().toUpperCase();
    const parsedPrice = Number(ticketPrice.trim());

    if (mode === "create") {
      await props.onSubmit({
        eventCode: formattedCode,
        name: name.trim(),
        venue: venue.trim(),
        category: category.trim(),
        eventDate: isoDate,
        ticketPrice: parsedPrice,
        seatsAvailable: Number(seatsAvailable.trim()),
      });
    } else {
      await props.onSubmit({
        eventCode: formattedCode,
        name: name.trim(),
        venue: venue.trim(),
        category: category.trim(),
        eventDate: isoDate,
        ticketPrice: parsedPrice,
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-border bg-white p-6 shadow-xs sm:p-8 dark:bg-[#17122b]"
    >
      {apiError && (
        <div className="mb-6">
          <ErrorMessage message={apiError} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          label="Event code"
          name="eventCode"
          placeholder="TECH-2027"
          value={eventCode}
          error={fieldErrors.eventCode}
          onChange={(e) => {
            setEventCode(e.target.value);
            clearError("eventCode");
          }}
        />

        <Input
          label="Category"
          name="category"
          placeholder="Technology, Music, Workshop..."
          value={category}
          error={fieldErrors.category}
          onChange={(e) => {
            setCategory(e.target.value);
            clearError("category");
          }}
        />

        <div className="sm:col-span-2">
          <Input
            label="Event name"
            name="name"
            placeholder="Annual Developer Summit"
            value={name}
            error={fieldErrors.name}
            onChange={(e) => {
              setName(e.target.value);
              clearError("name");
            }}
          />
        </div>

        <Input
          label="Venue"
          name="venue"
          placeholder="Bengaluru Convention Centre"
          value={venue}
          error={fieldErrors.venue}
          onChange={(e) => {
            setVenue(e.target.value);
            clearError("venue");
          }}
        />

        <Input
          label="Event date & time"
          name="eventDate"
          type="datetime-local"
          value={eventDate}
          error={fieldErrors.eventDate}
          onChange={(e) => {
            setEventDate(e.target.value);
            clearError("eventDate");
          }}
        />

        <Input
          label="Ticket price (₹)"
          name="ticketPrice"
          type="number"
          min="0"
          step="0.01"
          placeholder="499.00"
          value={ticketPrice}
          error={fieldErrors.ticketPrice}
          onChange={(e) => {
            setTicketPrice(e.target.value);
            clearError("ticketPrice");
          }}
        />

        {mode === "create" ? (
          <Input
            label="Available seats"
            name="seatsAvailable"
            type="number"
            min="0"
            step="1"
            placeholder="100"
            value={seatsAvailable}
            error={fieldErrors.seatsAvailable}
            onChange={(e) => {
              setSeatsAvailable(e.target.value);
              clearError("seatsAvailable");
            }}
          />
        ) : (
          <div className="flex flex-col justify-center rounded-xl border border-border bg-slate-50 px-4 py-3 text-xs text-muted dark:bg-[#120e22]">
            <span className="font-semibold text-heading">
              Current Seats: {initial?.seatsAvailable}
            </span>
            <span className="mt-1">
              Use &ldquo;Add Seats&rdquo; on Manage Events to increase seat
              inventory.
            </span>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
        <Link
          to="/admin/events"
          className="inline-flex items-center justify-center rounded-xl border border-border bg-white px-5 py-3 text-sm font-semibold text-heading transition-colors hover:bg-slate-50 dark:bg-[#1f1838] dark:hover:bg-[#2a214a]"
        >
          Cancel
        </Link>

        <Button
          type="submit"
          isLoading={isSubmitting}
          loadingText="Saving..."
        >
          <Save size={17} aria-hidden="true" />
          {mode === "create" ? "Create Event" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
