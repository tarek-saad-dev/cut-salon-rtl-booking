'use client';

import { useState } from 'react';
import { z } from 'zod';

// Only locally hosted, reviewed images belong in a future production collection.
const itemSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  style: z.string().trim().min(1),
  length: z.string().trim().min(1),
  image: z.object({
    src: z.string().regex(/^\/(?!\/)(?!.*\.\.)[a-zA-Z0-9/_-]+\.(?:webp|jpg|jpeg|png)$/i),
    alt: z.string().trim().min(1),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }).strict(),
}).strict();

export type LookbookItem = z.infer<typeof itemSchema>;

/** Fail closed: malformed entries must not become a partial public portfolio. */
export function parseLookbook(input: unknown): LookbookItem[] {
  const parsed = z.array(itemSchema).safeParse(input);
  if (!parsed.success || new Set(parsed.data.map((item) => item.id)).size !== parsed.data.length) return [];
  return parsed.data;
}

/** Presentation only. No collection or route is published until assets are approved. */
export function Lookbook({ items }: { items: LookbookItem[] }) {
  const [style, setStyle] = useState('');
  const [length, setLength] = useState('');
  const styles = [...new Set(items.map((item) => item.style))];
  const lengths = [...new Set(items.map((item) => item.length))];
  const visible = items.filter((item) => (!style || item.style === style) && (!length || item.length === length));

  return <section aria-label="Lookbook" className="mx-auto max-w-6xl px-4 py-8">
    <div className="flex flex-wrap gap-4">
      <label className="grid gap-1">Style<select className="min-h-11 rounded border px-3 text-black" value={style} onChange={(event) => setStyle(event.target.value)}><option value="">All styles</option>{styles.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <label className="grid gap-1">Length<select className="min-h-11 rounded border px-3 text-black" value={length} onChange={(event) => setLength(event.target.value)}><option value="">All lengths</option>{lengths.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
    </div>
    <p className="sr-only" aria-live="polite">{visible.length} looks</p>
    {visible.length === 0 ? <p className="mt-6">No looks match these filters.</p> : <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{visible.map((item) => <article key={item.id} className="overflow-hidden rounded-lg border"><img className="aspect-[4/5] w-full object-cover" src={item.image.src} alt={item.image.alt} width={item.image.width} height={item.image.height} loading="lazy" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" /><div className="p-4"><h3 className="font-bold">{item.title}</h3><p>{item.style} · {item.length}</p></div></article>)}</div>}
  </section>;
}
