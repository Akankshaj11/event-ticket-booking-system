export const isSafeHttpUrl = (value?: string): value is string => {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

export const getEventMapLink = (event: {
  venueLat?: number;
  venueLng?: number;
  venueMapUrl?: string;
}): string | null => {
  if (isSafeHttpUrl(event.venueMapUrl)) {
    return event.venueMapUrl.trim();
  }

  if (
    typeof event.venueLat === "number" &&
    typeof event.venueLng === "number" &&
    Number.isFinite(event.venueLat) &&
    Number.isFinite(event.venueLng)
  ) {
    return `https://www.google.com/maps?q=${event.venueLat},${event.venueLng}`;
  }

  return null;
};

export const getOsmEmbedUrl = (lat: number, lng: number): string => {
  const delta = 0.008;
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat},${lng}`;
};
