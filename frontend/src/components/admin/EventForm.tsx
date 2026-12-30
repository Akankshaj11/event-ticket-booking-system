import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Save } from "lucide-react";

import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import Input from "../common/Input";
import VenueMapPicker from "./VenueMapPicker";
import type {
  CreateEventInput,
  Event,
  UpdateEventInput,
} from "../../types/event.types";
import { isSafeHttpUrl } from "../../utils/map";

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
  venueMapUrl?: string;
  category?: string;
  description?: string;
  eventDate?: string;
  ticketPrice?: string;
  seatsAvailable?: string;
  discountPercent?: string;
  promoCode?: string;
  promoDiscount?: string;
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
  const [hasMapLocation, setHasMapLocation] = useState(
    Boolean(
      (initial?.venueLat !== undefined && initial?.venueLng !== undefined) ||
        initial?.venueMapUrl
    )
  );
  const [venueLat, setVenueLat] = useState<number | null>(
    initial?.venueLat ?? null
  );
  const [venueLng, setVenueLng] = useState<number | null>(
    initial?.venueLng ?? null
  );
  const [venueMapUrl, setVenueMapUrl] = useState(initial?.venueMapUrl ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [eventDate, setEventDate] = useState(
    initial?.eventDate ? toLocalDateTimeInput(initial.eventDate) : ""
  );
  const [ticketPrice, setTicketPrice] = useState(
    initial ? String(initial.ticketPrice) : "0"
  );
  const [seatsAvailable, setSeatsAvailable] = useState("100");
  const [hasDiscount, setHasDiscount] = useState(
    Boolean(initial?.discountPercent && initial.discountPercent > 0)
  );
  const [discountPercent, setDiscountPercent] = useState(
    initial?.discountPercent && initial.discountPercent > 0
      ? String(initial.discountPercent)
      : ""
  );
  const [hasPromoCode, setHasPromoCode] = useState(
    Boolean(initial?.promoCode && initial?.promoDiscount)
  );
  const [promoCode, setPromoCode] = useState(initial?.promoCode ?? "");
  const [promoDiscount, setPromoDiscount] = useState(
    initial?.promoDiscount !== undefined ? String(initial.promoDiscount) : ""
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const parsedCurrentPrice = Number(ticketPrice.trim());
  const isFreeEvent =
    ticketPrice.trim() === "" ||
    Number.isNaN(parsedCurrentPrice) ||
    parsedCurrentPrice === 0;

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

    if (description.trim().length > 2000) {
      errors.description = "Description is too long (maximum 2000 characters)";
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

    if (hasMapLocation && venueMapUrl.trim() && !isSafeHttpUrl(venueMapUrl)) {
      errors.venueMapUrl = "Enter a valid http:// or https:// map URL";
    }

    if (!isFreeEvent && hasDiscount) {
      const pctNum = Number(discountPercent);
      if (
        discountPercent.trim() === "" ||
        Number.isNaN(pctNum) ||
        pctNum <= 0 ||
        pctNum > 100 ||
        !/^\d+(\.\d{1,2})?$/.test(discountPercent.trim())
      ) {
        errors.discountPercent =
          "Enter a discount percentage between 0.01 and 100";
      }
    }

    if (!isFreeEvent && hasPromoCode) {
      const trimmedPromo = promoCode.trim();
      if (!trimmedPromo) {
        errors.promoCode = "Promo code is required";
      } else if (trimmedPromo.length > 30) {
        errors.promoCode = "Promo code is too long";
      }

      const promoDiscountNum = Number(promoDiscount);
      if (
        promoDiscount.trim() === "" ||
        Number.isNaN(promoDiscountNum) ||
        promoDiscountNum <= 0 ||
        !/^\d+(\.\d{1,2})?$/.test(promoDiscount.trim())
      ) {
        errors.promoDiscount =
          "Enter a positive discount amount with up to 2 decimal places";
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
    const allowOffers = parsedPrice > 0;
    const parsedDiscountPercent =
      allowOffers && hasDiscount ? Number(discountPercent.trim()) : undefined;
    const formattedPromoCode =
      allowOffers && hasPromoCode ? promoCode.trim().toUpperCase() : undefined;
    const parsedPromoDiscount =
      allowOffers && hasPromoCode ? Number(promoDiscount.trim()) : undefined;

    const trimmedDescription = description.trim();
    const trimmedMapUrl = venueMapUrl.trim();
    const hasCoords =
      hasMapLocation && venueLat !== null && venueLng !== null;

    if (mode === "create") {
      const createPayload: CreateEventInput = {
        eventCode: formattedCode,
        name: name.trim(),
        venue: venue.trim(),
        category: category.trim(),
        eventDate: isoDate,
        ticketPrice: parsedPrice,
        seatsAvailable: Number(seatsAvailable.trim()),
      };

      if (trimmedDescription) {
        createPayload.description = trimmedDescription;
      }

      if (hasCoords) {
        createPayload.venueLat = venueLat;
        createPayload.venueLng = venueLng;
      }

      if (hasMapLocation && trimmedMapUrl) {
        createPayload.venueMapUrl = trimmedMapUrl;
      }

      if (parsedDiscountPercent !== undefined) {
        createPayload.discountPercent = parsedDiscountPercent;
      }

      if (formattedPromoCode !== undefined && parsedPromoDiscount !== undefined) {
        createPayload.promoCode = formattedPromoCode;
        createPayload.promoDiscount = parsedPromoDiscount;
      }

      await props.onSubmit(createPayload);
    } else {
      const updatePayload: UpdateEventInput = {
        eventCode: formattedCode,
        name: name.trim(),
        venue: venue.trim(),
        venueLat: hasCoords ? venueLat : null,
        venueLng: hasCoords ? venueLng : null,
        venueMapUrl:
          hasMapLocation && trimmedMapUrl ? trimmedMapUrl : null,
        category: category.trim(),
        description: trimmedDescription || null,
        eventDate: isoDate,
        ticketPrice: parsedPrice,
        discountPercent:
          allowOffers && hasDiscount ? parsedDiscountPercent : null,
        promoCode: allowOffers && hasPromoCode ? formattedPromoCode : null,
        promoDiscount:
          allowOffers && hasPromoCode ? parsedPromoDiscount : null,
      };

      await props.onSubmit(updatePayload);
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

        <div className="w-full space-y-2 sm:col-span-2">
          <label
            htmlFor="description"
            className="block text-sm font-medium text-heading"
          >
            Description <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={2000}
            placeholder="Add event highlights, schedule details, or entry guidelines..."
            value={description}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description ? "description-error" : undefined
            }
            onChange={(e) => {
              setDescription(e.target.value);
              clearError("description");
            }}
            className={`w-full resize-y rounded-xl border bg-white px-4 py-3 text-sm text-heading outline-none transition placeholder:text-slate-400 focus:ring-2 dark:bg-[#1f1838] dark:text-slate-100 dark:placeholder:text-slate-500 ${
              fieldErrors.description
                ? "border-danger focus:ring-red-100 dark:focus:ring-rose-900/40"
                : "border-border focus:border-primary focus:ring-primary/10"
            }`}
          />
          {fieldErrors.description && (
            <p id="description-error" className="text-sm text-danger">
              {fieldErrors.description}
            </p>
          )}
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

        <div className="space-y-3 rounded-2xl border border-border bg-slate-50/70 p-4 sm:col-span-2 dark:bg-[#120e22]">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-heading">
            <input
              type="checkbox"
              checked={hasMapLocation}
              onChange={(e) => {
                setHasMapLocation(e.target.checked);
                if (!e.target.checked) {
                  clearError("venueMapUrl");
                }
              }}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            Add map location
          </label>

          {hasMapLocation && (
            <div className="space-y-4 pt-1 animate-fade-in">
              <VenueMapPicker
                lat={venueLat}
                lng={venueLng}
                onChange={(coords) => {
                  if (coords) {
                    setVenueLat(coords.lat);
                    setVenueLng(coords.lng);
                  } else {
                    setVenueLat(null);
                    setVenueLng(null);
                  }
                }}
                onSelectAddress={(address) => {
                  setVenue(address);
                  clearError("venue");
                }}
              />

              <Input
                label="Map link (optional Google Maps / OpenStreetMap URL)"
                name="venueMapUrl"
                type="url"
                placeholder="https://maps.google.com/?q=..."
                value={venueMapUrl}
                error={fieldErrors.venueMapUrl}
                onChange={(e) => {
                  setVenueMapUrl(e.target.value);
                  clearError("venueMapUrl");
                }}
              />
            </div>
          )}
        </div>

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
            const nextValue = e.target.value;
            setTicketPrice(nextValue);
            clearError("ticketPrice");
            const nextPriceNum = Number(nextValue.trim());
            if (nextValue.trim() === "" || Number.isNaN(nextPriceNum) || nextPriceNum === 0) {
              setHasDiscount(false);
              setHasPromoCode(false);
              clearError("discountPercent");
              clearError("promoCode");
              clearError("promoDiscount");
            }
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

      {/* Optional Discount & Promo Code */}
      <div className="mt-6 space-y-4 rounded-2xl border border-border bg-slate-50/70 p-5 dark:bg-[#120e22]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-wider text-muted uppercase">
            Discounts &amp; Offers (Optional)
          </p>
          {isFreeEvent && (
            <span className="text-xs text-muted">
              Not available for free events
            </span>
          )}
        </div>

        <div className="space-y-3">
          <label
            className={`flex items-center gap-2.5 text-sm font-medium ${
              isFreeEvent
                ? "cursor-not-allowed text-muted"
                : "cursor-pointer text-heading"
            }`}
          >
            <input
              type="checkbox"
              checked={!isFreeEvent && hasDiscount}
              disabled={isFreeEvent}
              onChange={(e) => {
                setHasDiscount(e.target.checked);
                if (!e.target.checked) {
                  clearError("discountPercent");
                }
              }}
              className="h-4 w-4 rounded border-border accent-primary disabled:opacity-50"
            />
            Add discount
          </label>

          {!isFreeEvent && hasDiscount && (
            <div className="max-w-xs pl-6 animate-fade-in">
              <Input
                label="Discount percentage (%)"
                name="discountPercent"
                type="number"
                min="0.01"
                max="100"
                step="0.01"
                placeholder="10"
                value={discountPercent}
                error={fieldErrors.discountPercent}
                onChange={(e) => {
                  setDiscountPercent(e.target.value);
                  clearError("discountPercent");
                }}
              />
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-border pt-4">
          <label
            className={`flex items-center gap-2.5 text-sm font-medium ${
              isFreeEvent
                ? "cursor-not-allowed text-muted"
                : "cursor-pointer text-heading"
            }`}
          >
            <input
              type="checkbox"
              checked={!isFreeEvent && hasPromoCode}
              disabled={isFreeEvent}
              onChange={(e) => {
                setHasPromoCode(e.target.checked);
                if (!e.target.checked) {
                  clearError("promoCode");
                  clearError("promoDiscount");
                }
              }}
              className="h-4 w-4 rounded border-border accent-primary disabled:opacity-50"
            />
            Add promo code
          </label>

          {!isFreeEvent && hasPromoCode && (
            <div className="grid grid-cols-1 gap-4 pl-6 sm:grid-cols-2 animate-fade-in">
              <Input
                label="Promo code"
                name="promoCode"
                placeholder="SAVE100"
                value={promoCode}
                error={fieldErrors.promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value.toUpperCase());
                  clearError("promoCode");
                }}
              />

              <Input
                label="Promo discount (₹)"
                name="promoDiscount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="100"
                value={promoDiscount}
                error={fieldErrors.promoDiscount}
                onChange={(e) => {
                  setPromoDiscount(e.target.value);
                  clearError("promoDiscount");
                }}
              />
            </div>
          )}
        </div>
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
