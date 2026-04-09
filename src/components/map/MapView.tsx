/**
 * MapView — Client Component
 *
 * Renders an interactive MapLibre GL JS map of wahi pana (storied places).
 * Uses the free OpenFreeMap "bright" style — no API key required for development.
 * Production should use a self-hosted tile server or OpenMapTiles.
 *
 * Accessibility:
 *   - Map is role="application" with aria-label
 *   - Keyboard users can navigate the place list below the map instead
 *   - Popup closes on Escape
 *
 * Phase 2:
 *   - Cluster markers at low zoom
 *   - Filter by island
 *   - Link popup to full wahi_pana detail page
 */
"use client";

import { useEffect, useRef, useState } from "react";
import type { WahiPanaFeature } from "@/app/(dashboard)/wahi-pana/page";

// Lazy-load maplibre-gl to avoid SSR issues — it uses browser APIs
type MapLibreModule = typeof import("maplibre-gl");

/** Center of the Hawaiian islands */
const HAWAII_CENTER: [number, number] = [-157.5, 20.5];
const HAWAII_ZOOM = 6.5;

/** OpenFreeMap public tile style — replace for production */
const MAP_STYLE =
  "https://tiles.openfreemap.org/styles/bright";

interface PopupInfo {
  place: WahiPanaFeature;
  x: number;
  y: number;
}

interface MapViewProps {
  places: WahiPanaFeature[];
}

export default function MapView({ places }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<InstanceType<MapLibreModule["Map"]> | null>(null);
  const [popup, setPopup] = useState<PopupInfo | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let map: InstanceType<MapLibreModule["Map"]> | null = null;

    async function initMap() {
      try {
        const maplibre = await import("maplibre-gl");
        await import("maplibre-gl/dist/maplibre-gl.css");

        map = new maplibre.Map({
          container: containerRef.current!,
          style: MAP_STYLE,
          center: HAWAII_CENTER,
          zoom: HAWAII_ZOOM,
          attributionControl: true,
        });

        mapRef.current = map;

        map.on("load", () => {
          // Build GeoJSON from the places array
          const geojson: GeoJSON.FeatureCollection = {
            type: "FeatureCollection",
            features: places.map((place) => ({
              type: "Feature",
              geometry: {
                type: "Point",
                coordinates: [
                  place.coordinates!.lng,
                  place.coordinates!.lat,
                ],
              },
              properties: {
                id: place.id,
                name: place.name,
                hawaiian_name: place.hawaiian_name,
                description: place.description,
                island: place.island,
              },
            })),
          };

          map!.addSource("wahi-pana", {
            type: "geojson",
            data: geojson,
          });

          // Marker layer
          map!.addLayer({
            id: "wahi-pana-circles",
            type: "circle",
            source: "wahi-pana",
            paint: {
              "circle-radius": 8,
              "circle-color": "#0c87e8",
              "circle-stroke-width": 2,
              "circle-stroke-color": "#ffffff",
              "circle-opacity": 0.85,
            },
          });

          // Click to show popup
          map!.on("click", "wahi-pana-circles", (e) => {
            const feature = e.features?.[0];
            if (!feature || !e.point) return;

            const props = feature.properties as WahiPanaFeature;
            setPopup({
              place: props,
              x: e.point.x,
              y: e.point.y,
            });
          });

          // Pointer cursor on hover
          map!.on("mouseenter", "wahi-pana-circles", () => {
            map!.getCanvas().style.cursor = "pointer";
          });
          map!.on("mouseleave", "wahi-pana-circles", () => {
            map!.getCanvas().style.cursor = "";
          });
        });

        map.on("error", (e) => {
          console.error("[MapView] MapLibre error:", e.error);
          setMapError("Map failed to load. Check your tile server configuration.");
        });
      } catch (err) {
        console.error("[MapView] Failed to initialize map:", err);
        setMapError("Map library failed to load.");
      }
    }

    void initMap();

    return () => {
      map?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once — places updates handled via source update below

  // Update GeoJSON source when places prop changes without re-mounting
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const source = map.getSource("wahi-pana") as
      | (ReturnType<typeof map.getSource> & { setData?: (data: GeoJSON.FeatureCollection) => void })
      | undefined;

    if (source && "setData" in source && typeof source.setData === "function") {
      source.setData({
        type: "FeatureCollection",
        features: places.map((place) => ({
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [place.coordinates!.lng, place.coordinates!.lat],
          },
          properties: place,
        })),
      });
    }
  }, [places]);

  // Close popup on Escape
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setPopup(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (mapError) {
    return (
      <div
        lang="en"
        className="flex h-full items-center justify-center rounded-xl bg-gray-100 p-8 text-center text-sm text-gray-500"
      >
        <div>
          <p className="font-medium text-gray-700">Map Unavailable</p>
          <p className="mt-1">{mapError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {/* Map container */}
      <div
        ref={containerRef}
        className="h-full w-full"
        role="application"
        aria-label="Interactive map of Hawaiian storied places (Wahi Pana)"
      />

      {/* Simple popup overlay */}
      {popup && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={popup.place.name}
          className="absolute z-10 max-w-xs rounded-xl border border-gray-200 bg-white p-4 shadow-lg"
          style={{
            left: Math.min(popup.x + 12, 300),
            top: Math.max(popup.y - 60, 8),
          }}
        >
          <button
            type="button"
            onClick={() => setPopup(null)}
            aria-label="Close"
            className="absolute right-2 top-2 text-gray-400 hover:text-gray-600"
          >
            &times;
          </button>
          {popup.place.hawaiian_name && (
            <p lang="haw" className="text-xs text-gray-400">
              {popup.place.hawaiian_name}
            </p>
          )}
          <p lang="en" className="font-semibold text-gray-900 pr-4">
            {popup.place.name}
          </p>
          {popup.place.island && (
            <p lang="en" className="text-xs text-gray-500 mt-0.5">
              {popup.place.island}
            </p>
          )}
          {popup.place.description && (
            <p lang="en" className="mt-2 text-xs text-gray-600 leading-relaxed line-clamp-3">
              {popup.place.description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
