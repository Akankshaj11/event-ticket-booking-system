import type { Event } from "../types/event.types";
import { getEventMapLink } from "./map";

const DEFAULT_DURATION_MS = 2 * 60 * 60 * 1000; // 2 hours

const toIcsDate = (date: Date): string =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

const escapeIcsText = (value: string): string =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");

export const buildEventDetailsText = (
  event: Event,
  tickets: number
): string => {
  const parts = [
    `Evently Booking Reminder: ${tickets} ${tickets === 1 ? "ticket" : "tickets"} booked (${event.eventCode}).`,
  ];

  if (event.description) {
    parts.push(event.description);
  }

  const mapLink = getEventMapLink(event);
  if (mapLink) {
    parts.push(`Map: ${mapLink}`);
  }

  return parts.join("\n\n");
};

export const buildGoogleCalendarUrl = (
  event: Event,
  tickets: number
): string => {
  const start = new Date(event.eventDate);
  const end = new Date(start.getTime() + DEFAULT_DURATION_MS);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.name,
    dates: `${toIcsDate(start)}/${toIcsDate(end)}`,
    location: event.venue,
    details: buildEventDetailsText(event, tickets),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const buildIcsContent = (
  event: Event,
  tickets: number,
  reminderMinutes: number
): string => {
  const start = new Date(event.eventDate);
  const end = new Date(start.getTime() + DEFAULT_DURATION_MS);
  const now = new Date();
  const safeReminder = Math.max(5, Math.round(reminderMinutes));

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Evently//Event Ticket Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}-${now.getTime()}@evently`,
    `DTSTAMP:${toIcsDate(now)}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(event.name)}`,
    `LOCATION:${escapeIcsText(event.venue)}`,
    `DESCRIPTION:${escapeIcsText(buildEventDetailsText(event, tickets))}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Reminder: ${event.name}`)}`,
    `TRIGGER:-PT${safeReminder}M`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.join("\r\n");
};

export const downloadIcsFile = (
  event: Event,
  tickets: number,
  reminderMinutes: number
): void => {
  const content = buildIcsContent(event, tickets, reminderMinutes);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const safeName = event.eventCode.toLowerCase().replace(/[^a-z0-9-_]+/g, "-");

  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName || "event"}-reminder.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
