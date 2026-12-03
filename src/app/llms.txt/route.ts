import { buildPublicDiscoveryText } from "@/lib/publicDiscovery";
export const dynamic = "force-static";
export function GET() {
  return new Response(buildPublicDiscoveryText(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}
