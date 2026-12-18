/** Google Maps embed (no API key). Lazy so it never delays the page. */
export default function BranchMap({ src, title }: { src: string; title: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-cut-bronze/25">
      <iframe
        src={src}
        width="100%"
        height="400"
        style={{ border: 0 }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        title={title}
      />
    </div>
  );
}
