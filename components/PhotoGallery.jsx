export default function PhotoGallery({ photos, name }) {
  if (!photos.length) return null;
  return (
    <section aria-label="Photos" className="card p-4 md:p-5">
      <h2 className="font-serif text-xl">Photos</h2>
      <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {photos.map((p) => (
          <li key={p.url}>
            <figure>
              <a href={p.url} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.caption || `Photo of ${name}`} className="aspect-square w-full rounded-2xl object-cover" />
              </a>
              {p.caption && <figcaption className="mt-1 break-words text-sm text-sand-200">{p.caption}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
