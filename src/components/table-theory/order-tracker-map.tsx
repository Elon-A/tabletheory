import { useEffect, useRef } from "react";

type Marker = { lat: number; lng: number; label: string; color?: string };

declare global {
  interface Window {
    google?: {
      maps: {
        Map: new (el: HTMLElement, opts: object) => {
          setCenter: (c: { lat: number; lng: number }) => void;
          fitBounds: (b: unknown) => void;
        };
        Marker: new (opts: object) => unknown;
        LatLngBounds: new () => {
          extend: (p: { lat: number; lng: number }) => void;
        };
        SymbolPath: { CIRCLE: unknown };
      };
    };
    __ttMapsPromise?: Promise<void>;
  }
}

function loadMaps(apiKey: string) {
  if (window.google?.maps) return Promise.resolve();
  if (window.__ttMapsPromise) return window.__ttMapsPromise;
  window.__ttMapsPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load Google Maps"));
    document.head.appendChild(s);
  });
  return window.__ttMapsPromise;
}

export function OrderTrackerMap({
  apiKey,
  destination,
  rider,
  className = "",
}: {
  apiKey: string;
  destination: { lat: number | null; lng: number | null; label?: string };
  rider: { lat: number | null; lng: number | null; label?: string } | null;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!apiKey || !ref.current) return;
    let cancelled = false;

    const markers: Marker[] = [];
    if (destination.lat != null && destination.lng != null) {
      markers.push({
        lat: destination.lat,
        lng: destination.lng,
        label: destination.label || "Delivery",
        color: "#1a1a1a",
      });
    }
    if (rider?.lat != null && rider.lng != null) {
      markers.push({
        lat: rider.lat,
        lng: rider.lng,
        label: rider.label || "Rider",
        color: "#c45c26",
      });
    }

    if (markers.length === 0) return;

    void loadMaps(apiKey)
      .then(() => {
        if (cancelled || !ref.current || !window.google?.maps) return;
        const center = markers[0]!;
        const map = new window.google.maps.Map(ref.current, {
          zoom: 14,
          center: { lat: center.lat, lng: center.lng },
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        const bounds = new window.google.maps.LatLngBounds();
        for (const m of markers) {
          new window.google.maps.Marker({
            position: { lat: m.lat, lng: m.lng },
            map,
            title: m.label,
          });
          bounds.extend({ lat: m.lat, lng: m.lng });
        }
        if (markers.length > 1) map.fitBounds(bounds);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [apiKey, destination.lat, destination.lng, destination.label, rider?.lat, rider?.lng, rider?.label]);

  if (!apiKey) {
    return (
      <div
        className={`rounded-2xl bg-surface ring-1 ring-hairline flex items-center justify-center text-xs text-muted-foreground p-6 ${className}`}
      >
        Add a Google Maps browser key in admin settings to show live tracking.
      </div>
    );
  }

  if (
    (destination.lat == null || destination.lng == null) &&
    (rider?.lat == null || rider?.lng == null)
  ) {
    return (
      <div
        className={`rounded-2xl bg-surface ring-1 ring-hairline flex items-center justify-center text-xs text-muted-foreground p-6 ${className}`}
      >
        Waiting for rider location… Map appears once the rider is on the road.
      </div>
    );
  }

  return <div ref={ref} className={`rounded-2xl overflow-hidden ring-1 ring-hairline min-h-[240px] ${className}`} />;
}
