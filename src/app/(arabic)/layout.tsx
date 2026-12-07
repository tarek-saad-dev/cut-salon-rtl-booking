import RootDocument from "@/app/RootDocument";
export { metadata, viewport } from "@/app/RootDocument";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootDocument language="ar">{children}</RootDocument>;
}
