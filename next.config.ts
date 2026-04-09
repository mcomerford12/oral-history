import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Partial Prerendering — opt in per route via export const experimental_ppr
    // ppr: true,
  },
  images: {
    remotePatterns: [
      {
        // Supabase Storage CDN — update <project-ref> with your project reference
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
