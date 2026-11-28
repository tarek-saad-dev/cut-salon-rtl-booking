import Link from "next/link";
import StructuredData from "@/components/StructuredData";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";
import { publicBranches, publicContact, type PublicBranch } from "@/lib/publicBranches";
import { loadPublicBranchCatalog } from "@/lib/publicBranchCatalog";

export default async function PublicBranchPage({ branch }: { branch: PublicBranch }) {
  const catalog = await loadPublicBranchCatalog(branch);
  const bookHref = buildBookHref({ mode: "branch", branch: branch.code });
  const otherBranch = publicBranches.find(item => item.code !== branch.code);
  return (
    <>
      <StructuredData path={branch.path} catalog={catalog} />
      <main lang="ar" dir="rtl" className="min-h-screen bg-cut-black pb-32 text-cut-ivory">
        <div className="mx-auto max-w-[1120px] px-5 py-12 md:px-10 md:py-20">
          <nav aria-label="مسار الصفحة" className="mb-10 flex items-center gap-3 text-sm text-cut-ivory/70">
            <Link href="/" className="hover:text-cut-warm-beige">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <span>{branch.label}</span>
          </nav>
          <header className="grid gap-8 border-b border-cut-bronze/20 pb-12 md:grid-cols-[1.4fr_1fr] md:items-end">
            <div>
              <p className="mb-4 text-xs font-bold tracking-[0.25em] text-cut-bronze" dir="ltr">CUT SALON / ALEXANDRIA</p>
              <h1 className="text-4xl font-black leading-tight md:text-6xl">حلاق رجالي في {branch.label}</h1>
              <p className="mt-5 max-w-xl text-base leading-8 text-cut-ivory/75">
                {branch.arabicName} في الإسكندرية. تعرّف على الخدمات والأسعار واختر الخدمة والحلاق والموعد المناسب لك من نظام الحجز أونلاين.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={bookHref} className="inline-flex min-h-12 items-center rounded-lg bg-cut-ivory px-6 font-bold text-cut-black">احجز في الفرع</Link>
                <a href={branch.mapUrl} className="inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/45 px-6 font-bold text-cut-ivory" target="_blank" rel="noopener noreferrer">الموقع على الخريطة</a>
              </div>
            </div>
            <aside className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-6">
              <h2 className="mb-3 text-xl font-bold">عنوان الفرع والتواصل</h2>
              <address className="not-italic leading-7 text-cut-ivory/80">{branch.address}</address>
              <a className="mt-4 inline-block font-bold text-cut-warm-beige" href={publicContact.whatsapp} target="_blank" rel="noopener noreferrer">
                واتساب CUT Salon: <span dir="ltr">{publicContact.telephone}</span>
              </a>
            </aside>
          </header>
          <section aria-labelledby="branch-services" className="py-12">
            <h2 id="branch-services" className="text-3xl font-black md:text-4xl">الخدمات والأسعار في {branch.label}</h2>
            <p className="mt-3 text-sm leading-7 text-cut-ivory/75">الأسعار بالجنيه المصري من قائمة الخدمات الحالية للفرع. راجع تفاصيل الخدمة والسعر النهائي عند الحجز.</p>
            {catalog?.length ? (
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                {catalog.map(group => (
                  <section key={group.id} className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5 md:p-6">
                    <h3 className="mb-4 text-xl font-bold">{group.name}</h3>
                    <ul className="divide-y divide-cut-bronze/15">
                      {group.services.map(service => (
                        <li key={service.id} id={"service-" + service.id} className="flex scroll-mt-32 items-center justify-between gap-3 py-4">
                          <div>
                            <p className="font-semibold">{service.name}</p>
                            {service.alternateName && <p className="mt-1 text-xs text-cut-ivory/65" lang="en" dir="ltr">{service.alternateName}</p>}
                            <Link href={buildBookHref({ mode: "branch", branch: branch.code, serviceIds: [service.id] })} className="mt-2 inline-block text-xs font-bold text-cut-warm-beige">احجز الخدمة</Link>
                          </div>
                          <p className="shrink-0 font-bold tabular-nums">{service.price.toLocaleString("en-US")} ج.م</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            ) : (
              <p className="mt-6 rounded-lg border border-cut-bronze/25 p-5 text-cut-ivory/80">
                قائمة الخدمات غير متاحة للعرض حاليًا. <Link href={bookHref} className="font-bold text-cut-warm-beige underline">انتقل للحجز للاطلاع على المتاح.</Link>
              </p>
            )}
          </section>
          <section className="border-t border-cut-bronze/20 py-8">
            <h2 className="text-2xl font-bold">كيف تحجز موعدك؟</h2>
            <p className="mt-3 leading-8 text-cut-ivory/75">اضغط احجز في الفرع، واختر الخدمة والحلاق والوقت المتاح ثم أكمل بيانات الحجز. المواعيد المعروضة تعتمد على توافر الحلاقين وقت الحجز.</p>
            <div className="mt-6 flex flex-wrap gap-5">
              <Link href={bookHref} className="font-bold text-cut-warm-beige underline">حجز موعد</Link>
              <Link href="/prices" className="font-bold text-cut-warm-beige underline">قائمة الأسعار</Link>
              {otherBranch && <Link href={otherBranch.path} className="font-bold text-cut-warm-beige underline">فرع {otherBranch.label}</Link>}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
