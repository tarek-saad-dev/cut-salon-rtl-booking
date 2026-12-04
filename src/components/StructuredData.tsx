import { buildStructuredData, serializeStructuredData, type StructuredPublicPath } from "@/lib/structuredData";

export default function StructuredData({ path }: { path: StructuredPublicPath }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(buildStructuredData(path)) }} />;
}
