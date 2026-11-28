import type { MetadataRoute } from "next";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { publicBranches } from "@/lib/publicBranches";

// Only existing public search landing pages; no inferred URLs or modification dates.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/prices", "/book", "/offers/november-protein", "/cut-club", ...publicBranches.map(branch => branch.path)].map((path) => ({
    url: new URL(path, CANONICAL_ORIGIN).href,
  }));
}
