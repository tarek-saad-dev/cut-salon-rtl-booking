import { buildStructuredData, serializeStructuredData, type StructuredPublicPath } from "@/lib/structuredData";
import type { PublicCatalogGroup } from "@/lib/publicBranchCatalog";

export default function StructuredData({ path, catalog }: { path: StructuredPublicPath; catalog?: PublicCatalogGroup[] | null }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(buildStructuredData(path, catalog)) }} />;
}
