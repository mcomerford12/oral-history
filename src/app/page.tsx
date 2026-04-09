/**
 * Landing / discovery page — public, no auth required.
 *
 * Rendered as a static page (no dynamic data on first load).
 * Content in both Hawaiian and English per the platform's bilingual mandate.
 */
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Papahana Moʻolelo — Nā Moʻolelo Hawaiʻi",
  description:
    "A community-governed archive preserving the oral histories, chants, songs, " +
    "and storied places of Native Hawaiian communities.",
};

// Feature cards shown on the landing page
const features = [
  {
    haw: "Nā Hoʻopaʻa Leo",
    en: "Recordings",
    description:
      "Audio and video recordings of oral histories, interviews, and community gatherings.",
    href: "/dashboard/recordings",
    icon: "🎙",
  },
  {
    haw: "Nā Moʻolelo",
    en: "Stories",
    description:
      "Curated narrative collections linking recordings, people, and places into living histories.",
    href: "/dashboard/moolelo",
    icon: "📖",
  },
  {
    haw: "Nā Wahi Pana",
    en: "Storied Places",
    description:
      "An interactive map of legendary and historically significant places across the Hawaiian islands.",
    href: "/dashboard/wahi-pana",
    icon: "🗺",
  },
  {
    haw: "Nā Kānaka",
    en: "People",
    description:
      "A directory of contributors, elders, and community members whose voices shape this archive.",
    href: "/dashboard/people",
    icon: "👥",
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-col">
      {/* ------------------------------------------------------------------ */}
      {/* Site header / navigation                                            */}
      {/* ------------------------------------------------------------------ */}
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <span className="text-lg font-semibold text-kai-700">
              Papahana Moʻolelo
            </span>
          </div>
          <nav aria-label="Primary navigation" lang="en">
            <ul className="flex items-center gap-6 text-sm">
              <li>
                <Link
                  href="/dashboard/wahi-pana"
                  className="text-gray-600 hover:text-kai-700 transition-colors"
                >
                  Wahi Pana
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="text-gray-600 hover:text-kai-700 transition-colors"
                >
                  E Komo Mai
                </Link>
              </li>
              <li>
                <Link
                  href="/signup"
                  className="rounded-lg bg-kai-600 px-4 py-2 text-white hover:bg-kai-700 transition-colors focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2"
                >
                  Join / Hoʻokuʻu
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      {/* ------------------------------------------------------------------ */}
      {/* Hero                                                                */}
      {/* ------------------------------------------------------------------ */}
      <main id="main-content" className="flex-1">
        <section
          aria-labelledby="hero-heading"
          className="bg-gradient-to-b from-kai-950 to-kai-800 px-4 py-24 text-center sm:px-6"
        >
          <div className="mx-auto max-w-3xl">
            {/* Hawaiian title */}
            <h1
              id="hero-heading"
              className="text-4xl font-bold tracking-tight text-white sm:text-5xl"
            >
              Papahana Moʻolelo
            </h1>
            {/* English subtitle */}
            <p
              lang="en"
              className="mt-3 text-xl font-light text-kai-200 sm:text-2xl"
            >
              Hawaiian Oral History Platform
            </p>
            <p
              lang="en"
              className="mx-auto mt-6 max-w-2xl text-base text-kai-100 leading-relaxed"
            >
              A community-governed archive preserving the voices, stories,
              chants, and sacred places of Native Hawaiian communities —
              guided by the principles of community sovereignty, OCAP, and
              the CARE framework.
            </p>
            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link
                href="/dashboard/recordings"
                lang="en"
                className="rounded-lg bg-white px-6 py-3 font-semibold text-kai-800 shadow hover:bg-kai-50 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-kai-800"
              >
                Explore the Archive
              </Link>
              <Link
                href="/signup"
                lang="en"
                className="rounded-lg border border-white/40 px-6 py-3 font-semibold text-white hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-kai-800"
              >
                Join the Community
              </Link>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Feature grid                                                      */}
        {/* ---------------------------------------------------------------- */}
        <section
          aria-labelledby="features-heading"
          className="mx-auto max-w-6xl px-4 py-20 sm:px-6"
        >
          <h2
            id="features-heading"
            className="text-center text-2xl font-bold text-gray-900"
          >
            He aha ka mea e loaʻa ai?
            <span lang="en" className="ml-2 text-lg font-normal text-gray-500">
              What you will find
            </span>
          </h2>

          <ul
            role="list"
            className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {features.map((feature) => (
              <li key={feature.href}>
                <Link
                  href={feature.href}
                  className="group block rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:border-kai-300 hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2"
                >
                  <span
                    role="img"
                    aria-hidden="true"
                    className="text-3xl"
                  >
                    {feature.icon}
                  </span>
                  <h3 className="mt-4 font-semibold text-gray-900">
                    {feature.haw}
                  </h3>
                  <p lang="en" className="mt-1 text-sm text-gray-500">
                    {feature.en}
                  </p>
                  <p
                    lang="en"
                    className="mt-3 text-sm text-gray-600 leading-relaxed"
                  >
                    {feature.description}
                  </p>
                  <span
                    lang="en"
                    aria-hidden="true"
                    className="mt-4 inline-block text-sm font-medium text-kai-600 group-hover:text-kai-700"
                  >
                    View &rarr;
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Values / principles section                                      */}
        {/* ---------------------------------------------------------------- */}
        <section
          aria-labelledby="values-heading"
          className="bg-aina-950 px-4 py-16 text-center sm:px-6"
        >
          <div className="mx-auto max-w-3xl">
            <h2
              id="values-heading"
              lang="en"
              className="text-xl font-semibold text-aina-200"
            >
              Guided by Community Sovereignty
            </h2>
            <p lang="en" className="mt-4 text-aina-300 leading-relaxed">
              This platform is built on the principle that the Hawaiian
              community owns and controls its own cultural heritage. Access
              levels — from{" "}
              <strong className="text-white">Akea (public)</strong> to{" "}
              <strong className="text-white">Kapu (sacred)</strong> — reflect
              traditional Hawaiian cultural protocols, not arbitrary technical
              categories.
            </p>
            <div
              lang="en"
              className="mt-8 flex flex-wrap justify-center gap-4 text-xs text-aina-400"
            >
              <span>OCAP Principles</span>
              <span aria-hidden="true">&middot;</span>
              <span>CARE Framework</span>
              <span aria-hidden="true">&middot;</span>
              <span>Archival-grade preservation</span>
              <span aria-hidden="true">&middot;</span>
              <span>ʻŌlelo Hawaiʻi first</span>
            </div>
          </div>
        </section>
      </main>

      {/* ------------------------------------------------------------------ */}
      {/* Footer                                                              */}
      {/* ------------------------------------------------------------------ */}
      <footer
        lang="en"
        className="border-t border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-500 sm:px-6"
      >
        <p>
          Papahana Moʻolelo &mdash; built with community, for community.
        </p>
        <p className="mt-1">
          For questions about access or cultural protocols, contact your
          designated Kahu.
        </p>
      </footer>
    </div>
  );
}
