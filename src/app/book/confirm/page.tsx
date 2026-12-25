import { redirect } from "next/navigation";

/**
 * Legacy booking route. Keeps the query string (utm_source/medium/campaign and
 * anything else a link carried) so the booking source is not lost on the hop.
 */
export default async function LegacyBookRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (Array.isArray(value)) {
      for (const item of value) query.append(key, item);
    } else if (value != null) {
      query.append(key, value);
    }
  }
  const suffix = query.toString();
  redirect(suffix ? `/book?${suffix}` : "/book");
}
