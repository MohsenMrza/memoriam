import { SUPABASE_URL, PHOTO_BUCKET } from "./supabase/config";

export function photoUrl(path) {
  if (!path) return null;
  if (path.startsWith("/")) return path; // bundled demo photos
  return `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
}

// Database row (or demo record) -> the shape the components use.
// `id` is the page address, e.g. /memorial/jane-doe-1a2b3c
export function toMemorial(row) {
  return {
    id: row.slug ?? row.id,
    name: row.name,
    headstoneText: row.headstone_text ?? row.headstoneText ?? "",
    born: row.born ?? "",
    died: row.died ?? "",
    photo: row.photo_path !== undefined ? photoUrl(row.photo_path) : row.photo,
    cemetery: row.cemetery ?? "",
    section: row.section ?? "",
    plot: row.plot ?? "",
    lot: row.lot ?? "",
    lat: row.lat ?? null,
    lng: row.lng ?? null,
    sections: row.sections ?? [],
    gallery: (row.gallery ?? []).map((g) => ({ url: photoUrl(g.path), caption: g.caption || "" })),
    published: row.published ?? true,
  };
}

export const years = (m) => (m.born || m.died ? `${m.born || "?"} – ${m.died || "?"}` : "");

export function graveLabel(m) {
  return [
    m.section && `Section ${m.section}`,
    m.lot && `Lot ${m.lot}`,
    m.plot && `Plot ${m.plot}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
