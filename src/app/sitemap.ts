import type { MetadataRoute } from "next";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { localizedRoutes } from "@/lib/localizedRoutes";
import { guidePaths } from "@/lib/guides";

// Only existing public search landing pages; no inferred URLs or modification dates.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/prices", "/book", "/cut-club", "/branches/gleem", "/branches/camp-caesar", "/services", "/services/hair-protein", "/groom", "/guides", ...guidePaths, ...Object.values(localizedRoutes), ...(process.env.CUT_STORE_ENABLED === "true" ? ["/store"] : [])].map((path) => ({
    url: new URL(path, CANONICAL_ORIGIN).href,
  }));
}
