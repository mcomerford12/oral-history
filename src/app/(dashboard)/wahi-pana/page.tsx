/**
 * Wahi Pana — Storied Places map view
 *
 * The page shell is a Server Component that fetches place data.
 * The interactive map itself is a Client Component (MapView) because
 * MapLibre GL JS requires browser APIs.
 *
 * Phase 1: load all accessible wahi_pana records and pass as GeoJSON to the map.
 * Phase 2: clustering, island filtering, sidebar detail panel.
 */
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import MapView from "@/components/map/MapView";
import type { WahiPana } from "@/lib/types/database";

export const metadata: Metadata = {
  title: "Nā Wahi Pana — Storied Places",
  description:
    "An interactive map of legendary and historically significant places across the Hawaiian islands.",
};

export interface WahiPanaFeature {
  id: string;
  name: string;
  hawaiian_name: string | null;
  description: string | null;
  island: string | null;
  coordinates: { lng: number; lat: number } | null;
}

export default async function WahiPanaPage() {
  const supabase = await createClient();

  const { data: places, error } = await supabase
    .from("wahi_pana")
    .select(
      "id, name, hawaiian_name, description, island, coordinates, access_level"
    )
    .order("name");

  if (error) {
    console.error("[wahi-pana/page] Supabase error:", error.message);
  }

  // Only pass places that have coordinates to the map
  const mappablePlaces: WahiPanaFeature[] = (places ?? [])
    .filter((p: Pick<WahiPana, "coordinates">) => p.coordinates != null)
    .map((p) => ({
      id: p.id,
      name: p.name,
      hawaiian_name: p.hawaiian_name,
      description: p.description,
      island: p.island,
      coordinates: p.coordinates,
    }));

  const allPlaces = places ?? [];

  return (
    <div className="flex flex-col gap-6" lang="en">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Nā Wahi Pana</h1>
        <p className="mt-1 text-sm text-gray-500">
          Storied Places — {allPlaces.length} places in the archive
          {mappablePlaces.length < allPlaces.length && (
            <span className="ml-1 text-gray-400">
              ({allPlaces.length - mappablePlaces.length} without coordinates)
            </span>
          )}
        </p>
      </div>

      {/* Map — full-width, fixed height */}
      <div
        className="overflow-hidden rounded-xl border border-gray-200 shadow-sm"
        style={{ height: "60vh", minHeight: 400 }}
      >
        <MapView places={mappablePlaces} />
      </div>

      {/* Place list below map for accessibility and non-JS fallback */}
      {allPlaces.length > 0 && (
        <section aria-labelledby="places-list-heading">
          <h2
            id="places-list-heading"
            className="text-lg font-semibold text-gray-900"
          >
            He Papa Inoa — Place Directory
          </h2>
          <ul role="list" className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm">
            {allPlaces.map((place) => (
              <li key={place.id} className="px-5 py-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    {place.hawaiian_name && (
                      <p lang="haw" className="text-xs text-gray-400">
                        {place.hawaiian_name}
                      </p>
                    )}
                    <p className="font-medium text-gray-900">{place.name}</p>
                    {place.description && (
                      <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                        {place.description}
                      </p>
                    )}
                  </div>
                  <div className="flex-shrink-0 text-right text-xs text-gray-400">
                    {place.island && <p>{place.island}</p>}
                    {place.coordinates ? (
                      <p className="text-aina-600">Has coordinates</p>
                    ) : (
                      <p className="text-gray-300">No coordinates</p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
