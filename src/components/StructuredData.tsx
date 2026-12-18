import { buildStructuredData, serializeStructuredData, type FaqItem, type StructuredPublicPath } from "@/lib/structuredData";

/** One JSON-LD graph per page; pass `faq` with the exact questions/answers rendered on the page. */
export default function StructuredData({ path, faq }: { path: StructuredPublicPath; faq?: readonly FaqItem[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(buildStructuredData(path, faq)) }} />;
}
