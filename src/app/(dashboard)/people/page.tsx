/**
 * People directory — Nā Kānaka
 *
 * Server Component. Lists people in the archive (contributors, elders, speakers).
 * Access to each person record is governed by the person.is_public flag and RLS.
 *
 * Phase 2: add island/community filters, genealogy tree links.
 */
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Nā Kānaka — People",
  description:
    "Community members, elders, and contributors whose voices are preserved in this archive.",
};

export default async function PeoplePage() {
  const supabase = await createClient();

  const { data: people, error } = await supabase
    .from("people")
    .select(
      "id, full_name, hawaiian_name, preferred_name, island_affiliation, community_affiliation, birth_year, death_year, is_public, access_level"
    )
    .order("full_name");

  if (error) {
    console.error("[people/page] Supabase error:", error.message);
  }

  const items = people ?? [];

  return (
    <div lang="en">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Nā Kānaka</h1>
        <p className="mt-1 text-sm text-gray-500">
          People &amp; Contributors — {items.length} in the archive
        </p>
      </div>

      {items.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm text-gray-500">
          No people records yet. They are created when recordings are uploaded
          and participants are linked.
        </div>
      ) : (
        <ul
          role="list"
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {items.map((person) => {
            const displayName =
              person.preferred_name ?? person.full_name;
            const initials = displayName
              .split(" ")
              .slice(0, 2)
              .map((n: string) => n.charAt(0).toUpperCase())
              .join("");

            const lifespan =
              person.birth_year
                ? `${person.birth_year}${person.death_year ? `–${person.death_year}` : "–"}`
                : null;

            return (
              <li key={person.id}>
                <div className="flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:border-gray-300 transition-all">
                  {/* Avatar */}
                  <div className="flex-shrink-0 h-12 w-12 rounded-full bg-kai-100 flex items-center justify-center text-kai-700 font-semibold text-sm">
                    {initials}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    {person.hawaiian_name && (
                      <p lang="haw" className="text-xs text-gray-400 truncate">
                        {person.hawaiian_name}
                      </p>
                    )}
                    <p className="font-semibold text-gray-900 truncate">
                      {displayName}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      {person.island_affiliation && (
                        <span>{person.island_affiliation}</span>
                      )}
                      {person.community_affiliation && (
                        <span>{person.community_affiliation}</span>
                      )}
                      {lifespan && (
                        <span className="text-gray-400">{lifespan}</span>
                      )}
                    </div>
                    <div className="mt-2">
                      {!person.is_public && (
                        <span className="badge-kapu text-xs">
                          Private profile
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
