import Link from "next/link";

/** Retired campaign URL: says the offer is over and sends visitors to booking or CUT CLUB. */
export default function OfferEndedPage({ title }: { title: string }) {
  return (
    <main dir="rtl" lang="ar" className="flex min-h-svh items-center justify-center bg-cut-black px-5 py-16 font-ui text-cut-ivory">
      <div className="w-full max-w-md text-center">
        <p className="text-xs font-bold tracking-[0.22em] text-cut-bronze">انتهى العرض</p>
        <h1 className="mt-4 text-3xl font-black leading-tight">{title} خلص</h1>
        <p className="mt-4 text-[15px] leading-7 text-cut-ivory/75">
          شكرًا لكل اللي شارك. تابع CUT CLUB عشان تعرف العروض الجاية أول بأول.
        </p>
        <div className="mt-8 grid gap-3">
          <Link href="/book" className="flex h-14 items-center justify-center rounded-2xl bg-cut-ivory text-lg font-bold text-cut-black">
            احجز موعدك
          </Link>
          <Link href="/club" className="flex h-12 items-center justify-center rounded-2xl border border-cut-bronze/40 font-bold text-cut-ivory">
            CUT CLUB
          </Link>
        </div>
      </div>
    </main>
  );
}
