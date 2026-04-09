import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "Papahana Moʻolelo — Hawaiian Oral History Platform",
    template: "%s | Papahana Moʻolelo",
  },
  description:
    "A community-governed archive preserving the moʻolelo, oli, mele, and wahi pana " +
    "of Native Hawaiian communities — on their own terms.",
  keywords: [
    "Hawaiian oral history",
    "moʻolelo",
    "ʻōlelo Hawaiʻi",
    "wahi pana",
    "oli",
    "mele",
    "Native Hawaiian",
    "cultural archive",
    "indigenous data sovereignty",
    "OCAP",
    "CARE principles",
  ],
  authors: [{ name: "Papahana Moʻolelo Community" }],
  creator: "Papahana Moʻolelo",
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: "haw",
    siteName: "Papahana Moʻolelo",
    title: "Papahana Moʻolelo — Hawaiian Oral History Platform",
    description:
      "Community-governed archive for Native Hawaiian oral histories, chants, songs, and storied places.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Papahana Moʻolelo",
    description:
      "Community-governed archive for Native Hawaiian oral histories.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#0c87e8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    /*
     * lang="haw" declares the primary language as Hawaiian (ISO 639-2).
     * Individual sections override with lang="en" where content is in English.
     * This matters for screen-reader pronunciation and search indexing.
     */
    <html lang="haw" className="h-full">
      <body className="flex h-full flex-col bg-gray-50 font-sans text-gray-900 antialiased">
        {/* Skip navigation for keyboard and assistive technology users */}
        <a href="#main-content" className="skip-link">
          Jump to main content
        </a>
        {children}
      </body>
    </html>
  );
}
