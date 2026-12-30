import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Search,
  Trash2,
} from "lucide-react";

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface VenueMapPickerProps {
  lat: number | null;
  lng: number | null;
  onChange: (coords: { lat: number; lng: number } | null) => void;
  onSelectAddress?: (address: string) => void;
}

const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];
const DEFAULT_ZOOM = 5;
const PIN_ZOOM = 15;

const roundCoord = (value: number): number =>
  Math.round(value * 1_000_000) / 1_000_000;

const createPinIcon = () =>
  L.divIcon({
    className: "evently-map-pin",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:linear-gradient(135deg,#6d28d9,#f43f5e);color:#fff;box-shadow:0 4px 12px rgba(109,40,217,0.45);border:2px solid #fff;">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
    </div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });

export default function VenueMapPicker({
  lat,
  lng,
  onChange,
  onSelectAddress,
}: VenueMapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      lat !== null && lng !== null ? [lat, lng] : DEFAULT_CENTER;
    const initialZoom = lat !== null && lng !== null ? PIN_ZOOM : DEFAULT_ZOOM;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      const nextLat = roundCoord(event.latlng.lat);
      const nextLng = roundCoord(event.latlng.lng);
      setSelectedAddress(null);
      onChangeRef.current({ lat: nextLat, lng: nextLng });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Initialize map only once; coordinate sync is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep marker synced with lat/lng props
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (lat === null || lng === null) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const position: [number, number] = [lat, lng];

    if (!markerRef.current) {
      const marker = L.marker(position, {
        draggable: true,
        icon: createPinIcon(),
      }).addTo(map);

      marker.on("dragend", () => {
        const nextPos = marker.getLatLng();
        setSelectedAddress(null);
        onChangeRef.current({
          lat: roundCoord(nextPos.lat),
          lng: roundCoord(nextPos.lng),
        });
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(position);
    }

    map.setView(position, Math.max(map.getZoom(), PIN_ZOOM));
  }, [lat, lng]);

  const handleSearch = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setStatusError("Enter a place or address to search");
      return;
    }

    setStatusError(null);
    setIsSearching(true);
    setResults([]);

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`;
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Search request failed");
      }

      const data = (await response.json()) as NominatimResult[];
      if (data.length === 0) {
        setStatusError("No matching places found. Try a broader search.");
      } else {
        setResults(data);
      }
    } catch {
      setStatusError("Unable to search locations right now. Try clicking on the map.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectResult = (result: NominatimResult) => {
    const nextLat = roundCoord(Number(result.lat));
    const nextLng = roundCoord(Number(result.lon));
    setResults([]);
    setStatusError(null);
    setSelectedAddress(result.display_name);
    onChange({ lat: nextLat, lng: nextLng });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setStatusError("Geolocation is not supported in this browser");
      return;
    }

    setStatusError(null);
    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        setSelectedAddress(null);
        onChange({
          lat: roundCoord(position.coords.latitude),
          lng: roundCoord(position.coords.longitude),
        });
      },
      () => {
        setIsLocating(false);
        setStatusError("Could not access your location. Click on the map instead.");
      },
      { timeout: 10000 }
    );
  };

  const hasPin = lat !== null && lng !== null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="text"
            aria-label="Search map location"
            placeholder="Search place or address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleSearch();
              }
            }}
            className="w-full rounded-xl border border-border bg-white py-2.5 pr-3 pl-9 text-sm text-heading outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10 dark:bg-[#1f1838] dark:placeholder:text-slate-500"
          />
        </div>

        <button
          type="button"
          onClick={() => void handleSearch()}
          disabled={isSearching}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3.5 py-2.5 text-xs font-semibold text-heading transition-colors hover:bg-primary-light/40 hover:text-primary disabled:opacity-60 dark:bg-[#1f1838]"
        >
          {isSearching ? (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          ) : (
            <Search size={14} aria-hidden="true" />
          )}
          Search
        </button>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={isLocating}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3.5 py-2.5 text-xs font-semibold text-heading transition-colors hover:bg-primary-light/40 hover:text-primary disabled:opacity-60 dark:bg-[#1f1838]"
        >
          {isLocating ? (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          ) : (
            <Crosshair size={14} aria-hidden="true" />
          )}
          My location
        </button>
      </div>

      {statusError && (
        <p className="text-xs font-medium text-danger" role="alert">
          {statusError}
        </p>
      )}

      {results.length > 0 && (
        <ul className="max-h-44 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-white text-xs shadow-sm dark:bg-[#17122b]">
          {results.map((result) => (
            <li key={result.place_id}>
              <button
                type="button"
                onClick={() => handleSelectResult(result)}
                className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-heading transition-colors hover:bg-primary-light/50"
              >
                <MapPin
                  size={14}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <span>{result.display_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        ref={containerRef}
        aria-label="Interactive venue map"
        className="relative z-0 h-72 w-full overflow-hidden rounded-xl border border-border bg-slate-100 dark:bg-[#1f1838]"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        {hasPin ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg bg-primary-light/60 px-2.5 py-1 font-mono text-[11px] font-semibold text-primary dark:text-violet-300">
              <MapPin size={12} aria-hidden="true" />
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </span>

            <a
              href={`https://www.google.com/maps?q=${lat},${lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              Preview
              <ExternalLink size={12} aria-hidden="true" />
            </a>

            {selectedAddress && onSelectAddress && (
              <button
                type="button"
                onClick={() => onSelectAddress(selectedAddress.slice(0, 200))}
                className="font-semibold text-success hover:underline"
              >
                Use address as venue
              </button>
            )}
          </div>
        ) : (
          <span>Click anywhere on the map or search to drop a venue pin.</span>
        )}

        {hasPin && (
          <button
            type="button"
            onClick={() => {
              setSelectedAddress(null);
              onChange(null);
            }}
            className="inline-flex items-center gap-1 font-semibold text-danger hover:underline"
          >
            <Trash2 size={12} aria-hidden="true" />
            Clear pin
          </button>
        )}
      </div>
    </div>
  );
}
