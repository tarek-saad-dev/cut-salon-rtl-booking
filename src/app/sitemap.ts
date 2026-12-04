import type { MetadataRoute } from "next";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { localizedRoutes } from "@/lib/localizedRoutes";

// Only existing public search landing pages; no inferred URLs or modification dates.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/prices", "/book", "/cut-club", "/branches/gleem", "/branches/camp-caesar", "/services", "/services/hair-protein", "/groom", ...Object.values(localizedRoutes)].map((path) => ({
    url: new URL(path, CANONICAL_ORIGIN).href,
  }));
}
