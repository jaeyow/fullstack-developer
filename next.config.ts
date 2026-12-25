import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The old site's addresses all end in a slash.
  trailingSlash: true,
  // Next.js cannot serve a public file with a comma in its name, so these two were renamed.
  redirects: async () => [
    {
      source: "/images/matrix-factorization-recommender/Electronics,%20Outdoor,%20Footwear.png",
      destination: "/images/matrix-factorization-recommender/electronics-outdoor-footwear.png",
      permanent: true,
    },
    {
      source: "/images/matrix-factorization-recommender/Furniture,%20Homedecor,%20Housewares.png",
      destination: "/images/matrix-factorization-recommender/furniture-homedecor-housewares.png",
      permanent: true,
    },
    // The same two addresses with the commas percent-encoded.
    {
      source: "/images/matrix-factorization-recommender/Electronics%2C%20Outdoor%2C%20Footwear.png",
      destination: "/images/matrix-factorization-recommender/electronics-outdoor-footwear.png",
      permanent: true,
    },
    {
      source: "/images/matrix-factorization-recommender/Furniture%2C%20Homedecor%2C%20Housewares.png",
      destination: "/images/matrix-factorization-recommender/furniture-homedecor-housewares.png",
      permanent: true,
    },
    // The old resume page became the About page.
    { source: "/jose-reyes-resume/", destination: "/about/", permanent: true },
    // The old site spread its home page over /page2/ to /page8/; every post is
    // on the one home page now.
    ...Array.from({ length: 7 }, (_, index) => ({
      source: `/page${index + 2}/`,
      destination: "/",
      permanent: true,
    })),
  ],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
