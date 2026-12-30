import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  MapPin,
  Settings2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Ticket,
  X,
} from "lucide-react";

import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import type { Event } from "../../types/event.types";
import type {
  FeedbackSentiment,
  PersonalizedRecommendationsResponse,
  RecommendationTechnique,
  RecommendedEvent,
  UpdatePreferencesInput,
  UserPreferences,
} from "../../types/recommendation.types";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDateTime } from "../../utils/formatDate";
import { getErrorMessage } from "../../utils/getErrorMessage";

const TECHNIQUE_LABELS: Record<RecommendationTechnique, string> = {
  content_based: "Content-Based",
  semantic: "Semantic",
  collaborative: "Collaborative",
};

const AUTOPLAY_INTERVAL_MS = 4800;

interface PreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableCategories: string[];
  initialPreferences: UserPreferences;
  onSave: (input: UpdatePreferencesInput) => Promise<void>;
}

function PreferencesModal({
  isOpen,
  onClose,
  availableCategories,
  initialPreferences,
  onSave,
}: PreferencesModalProps) {
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialPreferences.preferredCategories
  );
  const [location, setLocation] = useState(
    initialPreferences.preferredLocation ?? ""
  );
  const [maxBudget, setMaxBudget] = useState(
    initialPreferences.maxBudget !== undefined
      ? String(initialPreferences.maxBudget)
      : ""
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const categoryChoices = Array.from(
    new Set([...availableCategories, ...initialPreferences.preferredCategories])
  ).sort();

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const budgetTrimmed = maxBudget.trim();
    let parsedBudget: number | null = null;
    if (budgetTrimmed !== "") {
      const num = Number(budgetTrimmed);
      if (Number.isNaN(num) || num < 0) {
        setError("Please enter a valid non-negative budget in ₹.");
        return;
      }
      parsedBudget = Math.round(num * 100) / 100;
    }

    setIsSaving(true);
    try {
      await onSave({
        preferredCategories: selectedCategories,
        preferredLocation: location.trim() ? location.trim() : null,
        maxBudget: parsedBudget,
      });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-fade-in"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="preferences-modal-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-white shadow-2xl animate-scale-in dark:bg-[#17122b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2
              id="preferences-modal-title"
              className="text-base font-bold text-heading"
            >
              Personalize Your Feed
            </h2>
            <p className="text-xs text-muted">
              Tell Evently what you love for smarter recommendations.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close preferences dialog"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-1.5 text-muted hover:bg-primary-light/50 hover:text-primary"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5 p-6">
          {/* Categories */}
          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
              Preferred Categories
            </p>
            {categoryChoices.length === 0 ? (
              <p className="text-xs text-muted">
                Categories will appear once events are listed.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {categoryChoices.map((cat) => {
                  const selected = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                        selected
                          ? "bg-linear-to-r from-primary to-accent text-white shadow-xs"
                          : "border border-border bg-slate-50 text-heading hover:border-primary/40 hover:text-primary dark:bg-[#221a3e] dark:hover:text-violet-300"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Location */}
          <div>
            <label
              htmlFor="pref-location-input"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase"
            >
              Preferred City / Venue
            </label>
            <input
              id="pref-location-input"
              type="text"
              placeholder="e.g. Pune, Mumbai, Bengaluru"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-heading outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15 dark:bg-[#1f1838]"
            />
          </div>

          {/* Max Budget */}
          <div>
            <label
              htmlFor="pref-budget-input"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase"
            >
              Maximum Ticket Budget (₹)
            </label>
            <input
              id="pref-budget-input"
              type="number"
              min="0"
              step="1"
              placeholder="e.g. 1000 (leave blank for any)"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-heading outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15 dark:bg-[#1f1838]"
            />
          </div>

          {error && <ErrorMessage message={error} />}

          <div className="flex justify-end gap-2.5 border-t border-border pt-4">
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSaving}
              loadingText="Saving..."
            >
              Save Preferences
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

interface SpotlightCardProps {
  event: RecommendedEvent;
  isFeatured: boolean;
  isCarousel: boolean;
  isSaved: boolean;
  feedback?: FeedbackSentiment;
  onCardClick: () => void;
  onToggleSave: (eventId: string) => void;
  onToggleFeedback: (eventId: string, sentiment: FeedbackSentiment) => void;
}

function SpotlightEventCard({
  event,
  isFeatured,
  isCarousel,
  isSaved,
  feedback,
  onCardClick,
  onToggleSave,
  onToggleFeedback,
}: SpotlightCardProps) {
  const matchPercent = Math.round(event.scoreBreakdown.hybrid * 100);
  const isFree = event.ticketPrice === 0;
  const isLowSeats = event.seatsAvailable > 0 && event.seatsAvailable <= 10;

  return (
    <article
      onClick={onCardClick}
      className={`group relative flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-px transition-all duration-500 ${
        isFeatured
          ? "bg-linear-to-br from-violet-400 via-fuchsia-400 to-rose-400 shadow-[0_24px_60px_-15px_rgba(124,58,237,0.55)]"
          : "bg-white/15 hover:bg-white/25"
      }`}
    >
      <div
        className={`relative flex h-full min-h-60 flex-col justify-between overflow-hidden rounded-[calc(1rem-1px)] p-5 sm:p-6 ${
          isFeatured
            ? "bg-linear-to-br from-[#1d143b] via-[#26184e] to-[#3a163d] text-white"
            : "bg-[#1a1333]/95 text-white/90"
        }`}
      >
        {/* Subtle ad sheen sweep across the zoomed spotlight card */}
        {isFeatured && (
          <div
            aria-hidden="true"
            className="animate-ad-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-linear-to-r from-transparent via-white/10 to-transparent"
          />
        )}

        {/* Ambient glow corner */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full blur-2xl transition-opacity duration-500 ${
            isFeatured
              ? "bg-rose-500/30 opacity-100"
              : "bg-violet-500/20 opacity-40"
          }`}
        />

        <div className="relative">
          {/* Top editorial ribbon + action buttons */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {isFeatured && isCarousel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-linear-to-r from-amber-400 to-rose-500 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-slate-950 uppercase shadow-sm">
                  <Flame size={10} aria-hidden="true" />
                  Spotlight
                </span>
              )}
              <span className="rounded-md bg-white/12 px-2 py-0.5 text-[11px] font-semibold text-violet-100 backdrop-blur-xs">
                {event.category}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                  isFeatured
                    ? "bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/30"
                    : "bg-white/10 text-violet-200"
                }`}
              >
                {matchPercent}% match
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={
                  isSaved
                    ? `Remove ${event.name} from saved`
                    : `Save ${event.name}`
                }
                aria-pressed={isSaved}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(event.id);
                }}
                className={`rounded-lg p-1.5 transition-colors ${
                  isSaved
                    ? "bg-violet-500/30 text-violet-200"
                    : "text-violet-200/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Bookmark
                  size={14}
                  className={isSaved ? "fill-current" : ""}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                aria-label={`Like ${event.name}`}
                aria-pressed={feedback === "LIKE"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFeedback(event.id, "LIKE");
                }}
                className={`rounded-lg p-1.5 transition-colors ${
                  feedback === "LIKE"
                    ? "bg-emerald-500/25 text-emerald-300"
                    : "text-violet-200/70 hover:bg-white/10 hover:text-emerald-300"
                }`}
              >
                <ThumbsUp
                  size={14}
                  className={feedback === "LIKE" ? "fill-current" : ""}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                aria-label={`Not interested in ${event.name}`}
                aria-pressed={feedback === "DISLIKE"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFeedback(event.id, "DISLIKE");
                }}
                className={`rounded-lg p-1.5 transition-colors ${
                  feedback === "DISLIKE"
                    ? "bg-rose-500/25 text-rose-300"
                    : "text-violet-200/70 hover:bg-white/10 hover:text-rose-300"
                }`}
              >
                <ThumbsDown
                  size={14}
                  className={feedback === "DISLIKE" ? "fill-current" : ""}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Headline */}
          <h3
            className={`mt-3.5 font-extrabold tracking-tight text-white transition-all duration-300 ${
              isFeatured
                ? "text-xl leading-snug sm:text-2xl"
                : "line-clamp-1 text-base leading-snug sm:text-lg"
            }`}
          >
            {event.name}
          </h3>

          {/* Meta details */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-violet-200/85">
            <span className="inline-flex items-center gap-1.5 truncate">
              <MapPin size={13} className="shrink-0 text-rose-300" aria-hidden="true" />
              <span className="truncate">{event.venue}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays
                size={13}
                className="shrink-0 text-violet-300"
                aria-hidden="true"
              />
              {formatDateTime(event.eventDate)}
            </span>
          </div>

          {/* Recommendation reason pill */}
          {event.reasons.length > 0 && (
            <p className="mt-3 text-xs font-medium text-violet-200">
              • {event.reasons[0]}
            </p>
          )}
        </div>

        {/* Bottom ticket-stub ad CTA */}
        <div className="relative mt-5 flex items-center justify-between gap-3 border-t border-dashed border-white/20 pt-3.5">
          <div>
            <p className="text-[10px] font-semibold tracking-wider text-violet-200/65 uppercase">
              {isLowSeats ? `Only ${event.seatsAvailable} seats left` : "Pass starts at"}
            </p>
            <p className="text-lg font-extrabold text-white">
              {isFree ? "Free Entry" : formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all duration-200 ${
              isFeatured
                ? "bg-linear-to-r from-primary to-accent text-white shadow-lg shadow-rose-600/25 group-hover:scale-105"
                : "bg-white/10 text-violet-100 group-hover:bg-white/20"
            }`}
          >
            <Ticket size={13} aria-hidden="true" />
            {isFeatured ? "Book Now" : "View"}
            <ArrowRight size={13} aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}

/**
 * Compute shortest circular offset from activeIndex to index:
 * e.g. with 5 items and activeIndex=0: index 4 -> -1, index 0 -> 0, index 1 -> +1
 */
const getCircularOffset = (
  index: number,
  activeIndex: number,
  total: number
): number => {
  let diff = index - activeIndex;
  const half = total / 2;
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
};

interface RecommendedEventsSectionProps {
  data: PersonalizedRecommendationsResponse | null;
  isLoading: boolean;
  availableCategories: string[];
  preferences: UserPreferences;
  savedEventIds: Set<string>;
  feedbackMap: Record<string, FeedbackSentiment>;
  onSelectEvent: (event: Event) => void;
  onToggleSave: (eventId: string) => void;
  onToggleFeedback: (eventId: string, sentiment: FeedbackSentiment) => void;
  onSavePreferences: (input: UpdatePreferencesInput) => Promise<void>;
}

export default function RecommendedEventsSection({
  data,
  isLoading,
  availableCategories,
  preferences,
  savedEventIds,
  feedbackMap,
  onSelectEvent,
  onToggleSave,
  onToggleFeedback,
  onSavePreferences,
}: RecommendedEventsSectionProps) {
  const [isPrefsOpen, setIsPrefsOpen] = useState(false);
  const [rawActiveIndex, setRawActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const recommendations: RecommendedEvent[] = data?.recommendations ?? [];
  const total = recommendations.length;
  const useCarousel = total >= 3;
  const activeIndex = total > 0 ? rawActiveIndex % total : 0;

  const goNext = useCallback(() => {
    if (total === 0) return;
    setRawActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total === 0) return;
    setRawActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (!useCarousel || isPaused || isPrefsOpen) return;

    const timer = window.setInterval(() => {
      setRawActiveIndex((prev) => (prev + 1) % total);
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [useCarousel, isPaused, isPrefsOpen, total]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) > 45) {
      if (deltaX < 0) goNext();
      else goPrev();
    }
  };

  if (isLoading && !data) {
    return (
      <section
        aria-label="Loading personalized recommendations"
        className="rounded-3xl bg-linear-to-br from-spotlight via-[#211543] to-[#34123d] p-6 sm:p-8"
      >
        <div className="h-6 w-56 rounded-lg bg-white/15 animate-pulse" />
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 rounded-2xl bg-white/10 animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (!data || total === 0) {
    return null;
  }

  return (
    <section
      aria-label="Recommended for you"
      aria-roledescription={useCarousel ? "carousel" : undefined}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={(e) => {
        if (!useCarousel) return;
        if (e.key === "ArrowLeft") goPrev();
        if (e.key === "ArrowRight") goNext();
      }}
      className="animate-fade-in relative overflow-hidden rounded-3xl bg-linear-to-br from-spotlight via-[#211543] to-[#34123d] px-3 py-4 text-white shadow-2xl shadow-violet-950/25 ring-1 ring-white/10 sm:px-5 sm:py-5"
    >
      {/* Decorative spotlight background orbs + subtle dot grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-violet-500/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-rose-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-25"
      />

      {/* Editorial Header */}
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-rose-200 uppercase ring-1 ring-white/15 backdrop-blur-xs">
              <Sparkles size={10} className="text-amber-300" aria-hidden="true" />
              Featured Picks
            </span>
            {data.activeTechniques.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-[10px] font-semibold text-violet-200"
              >
                {TECHNIQUE_LABELS[tech]}
              </span>
            ))}
          </div>

          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
            Recommended for You
          </h2>
          <p className="mt-0.5 text-xs text-violet-200/80 sm:text-sm">
            {data.isColdStart
              ? "Set your interests, save events, or book tickets to unlock sharper personalized picks."
              : "Curated live experiences matched to your taste, location, budget, and past activity."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsPrefsOpen(true)}
          className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-all hover:bg-white/20 active:scale-95"
        >
          <Settings2 size={14} aria-hidden="true" />
          Personalize
        </button>
      </div>

      {/* Spotlight Carousel (when >= 3 recommendations) */}
      {useCarousel ? (
        <div
          className="relative mt-4 px-2 sm:px-3 lg:px-4"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Stage */}
          <div className="relative mx-auto flex min-h-72 items-center justify-center sm:min-h-76">
            {recommendations.map((event, idx) => {
              const offset = getCircularOffset(idx, activeIndex, total);
              const isCenter = offset === 0;
              const isAdjacent = Math.abs(offset) === 1;
              const isVisible = isCenter || isAdjacent;

              const desktopTransform = isCenter
                ? "translateX(0%) scale(1.06)"
                : offset === -1
                  ? "translateX(-102%) scale(0.93)"
                  : offset === 1
                    ? "translateX(102%) scale(0.93)"
                    : offset < 0
                      ? "translateX(-200%) scale(0.78)"
                      : "translateX(200%) scale(0.78)";

              return (
                <div
                  key={event.id}
                  data-carousel-slide={isCenter ? "active" : isAdjacent ? "adjacent" : "hidden"}
                  aria-hidden={!isVisible}
                  className={`absolute w-[92%] max-w-lg min-w-0 sm:w-[82%] lg:w-[33.2%] lg:max-w-none ${
                    isCenter
                      ? "z-30 opacity-100"
                      : isAdjacent
                        ? "z-20 hidden opacity-80 hover:opacity-95 lg:block"
                        : "pointer-events-none z-10 opacity-0"
                  }`}
                  style={{
                    transform: desktopTransform,
                    transition:
                      "transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms ease, filter 500ms ease",
                    filter: isCenter ? "none" : "brightness(0.9)",
                  }}
                >
                  <SpotlightEventCard
                    event={event}
                    isFeatured={isCenter}
                    isCarousel
                    isSaved={savedEventIds.has(event.id)}
                    feedback={feedbackMap[event.id]}
                    onCardClick={() => {
                      if (isCenter) {
                        onSelectEvent(event);
                      } else {
                        setRawActiveIndex(idx);
                      }
                    }}
                    onToggleSave={onToggleSave}
                    onToggleFeedback={onToggleFeedback}
                  />
                </div>
              );
            })}

            {/* Left Arrow */}
            <button
              type="button"
              aria-label="Previous recommendation"
              onClick={goPrev}
              className="absolute -left-1 z-40 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#140f26]/90 text-white shadow-lg backdrop-blur-md transition-all hover:scale-110 hover:border-white/50 hover:bg-primary active:scale-95 sm:-left-3 lg:-left-4 lg:h-10 lg:w-10"
            >
              <ChevronLeft size={19} aria-hidden="true" />
            </button>

            {/* Right Arrow */}
            <button
              type="button"
              aria-label="Next recommendation"
              onClick={goNext}
              className="absolute -right-1 z-40 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#140f26]/90 text-white shadow-lg backdrop-blur-md transition-all hover:scale-110 hover:border-white/50 hover:bg-primary active:scale-95 sm:-right-3 lg:-right-4 lg:h-10 lg:w-10"
            >
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          </div>

          {/* Indicator Dots with Autoplay Progress */}
          <div
            className="relative mt-3.5 flex items-center justify-center gap-2"
            role="tablist"
            aria-label="Recommendation slides"
          >
            {recommendations.map((event, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={event.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Go to recommendation ${idx + 1}: ${event.name}`}
                  onClick={() => setRawActiveIndex(idx)}
                  className={`relative h-2 overflow-hidden rounded-full transition-all duration-300 ${
                    isActive
                      ? "w-10 bg-white/25"
                      : "w-2 bg-white/30 hover:bg-white/60"
                  }`}
                >
                  {isActive && (
                    <span
                      key={`${activeIndex}-${isPaused ? "paused" : "play"}`}
                      className={`block h-full w-full rounded-full bg-linear-to-r from-violet-400 to-rose-400 ${
                        !isPaused && !isPrefsOpen
                          ? "animate-carousel-progress"
                          : ""
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Static Spotlight Grid (when < 3 recommendations) */
        <div className="relative mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((event, idx) => (
            <SpotlightEventCard
              key={event.id}
              event={event}
              isFeatured={idx === 0}
              isCarousel={false}
              isSaved={savedEventIds.has(event.id)}
              feedback={feedbackMap[event.id]}
              onCardClick={() => onSelectEvent(event)}
              onToggleSave={onToggleSave}
              onToggleFeedback={onToggleFeedback}
            />
          ))}
        </div>
      )}

      <PreferencesModal
        key={isPrefsOpen ? "open" : "closed"}
        isOpen={isPrefsOpen}
        onClose={() => setIsPrefsOpen(false)}
        availableCategories={availableCategories}
        initialPreferences={preferences}
        onSave={onSavePreferences}
      />
    </section>
  );
}
