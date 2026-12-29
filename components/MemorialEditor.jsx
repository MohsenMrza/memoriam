"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import LeafletMap from "./LeafletMap";
import { createClient } from "@/lib/supabase/client";
import { PHOTO_BUCKET } from "@/lib/supabase/config";
import { photoUrl } from "@/lib/memorial-shape";

const field = "mt-1 w-full rounded-xl bg-sand-100 px-4 py-2.5 text-forest-950";
const small = "rounded-full border border-sand-300/60 px-3 py-1 text-sm hover:bg-forest-800 disabled:opacity-40";
const uid = () => Math.random().toString(36).slice(2, 10);

// Shrinks a photo before upload. Re-encoding also removes hidden GPS/camera data.
async function toJpeg(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error("Couldn't process that image.");
  return { blob, preview: URL.createObjectURL(blob) };
}

const slugify = (name) =>
  (name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "memorial") + "-" + uid().slice(0, 6);

function initialState(row) {
  return {
    name: row?.name ?? "",
    headstone_text: row?.headstone_text ?? "",
    born: row?.born ?? "",
    died: row?.died ?? "",
    cemetery: row?.cemetery ?? "",
    section: row?.section ?? "",
    lot: row?.lot ?? "",
    plot: row?.plot ?? "",
    lat: row?.lat ?? null,
    lng: row?.lng ?? null,
    published: row?.published ?? false,
    portrait: row?.photo_path ? { path: row.photo_path } : null,
    gallery: (row?.gallery ?? []).map((g) => ({ key: uid(), path: g.path, caption: g.caption || "" })),
    sections: row
      ? (row.sections ?? []).map((s) => ({ id: s.id || uid(), title: s.title, body: s.body }))
      : ["Biography", "Family", "Stories"].map((title) => ({ id: uid(), title, body: "" })),
  };
}

export default function MemorialEditor({ userId, row }) {
  const router = useRouter();
  const [form, setForm] = useState(() => initialState(row));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const input = (key, label, max, extra = {}) => (
    <label className="block">
      {label}
      <input value={form[key]} maxLength={max} onChange={(e) => set({ [key]: e.target.value })} className={field} {...extra} />
    </label>
  );

  const editSection = (id, patch) =>
    setForm((f) => ({ ...f, sections: f.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));

  function moveSection(i, by) {
    setForm((f) => {
      const next = [...f.sections];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return { ...f, sections: next };
    });
  }

  async function addPhotos(e, portrait) {
    const files = [...e.target.files];
    e.target.value = "";
    setError("");
    try {
      const images = await Promise.all(files.map(toJpeg));
      if (!images.length) return;
      if (portrait) set({ portrait: images[0] });
      else
        setForm((f) => ({
          ...f,
          gallery: [...f.gallery, ...images.map((i) => ({ ...i, key: uid(), caption: "" }))].slice(0, 30),
        }));
    } catch {
      setError("That file couldn't be read as a photo. Try a JPG or PNG.");
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) return setError("Location isn't available on this device.");
    navigator.geolocation.getCurrentPosition(
      (p) => set({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
      () => setError("Couldn't get your location. Tap the map instead."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function save(e) {
    e.preventDefault();
    if (!form.name.trim()) return setError("Please enter a name.");
    setBusy(true);
    setError("");
    const supabase = createClient();
    const bucket = supabase.storage.from(PHOTO_BUCKET);
    const uploaded = [];

    async function upload(photo) {
      if (!photo) return null;
      if (photo.path) return photo.path;
      const path = `${userId}/${crypto.randomUUID?.() ?? Date.now() + "-" + uid()}.jpg`;
      const { error } = await bucket.upload(path, photo.blob, { contentType: "image/jpeg" });
      if (error) throw error;
      uploaded.push(path);
      return path;
    }

    try {
      const photo_path = await upload(form.portrait);
      const gallery = [];
      for (const g of form.gallery) gallery.push({ path: await upload(g), caption: g.caption.trim() });

      const { portrait, ...rest } = form;
      const values = {
        ...rest,
        name: form.name.trim(),
        photo_path,
        gallery,
        sections: form.sections
          .filter((s) => s.title.trim() || s.body.trim())
          .map((s) => ({ id: s.id, title: s.title.trim() || "Untitled", body: s.body.trim() })),
      };

      // The updated_at check stops one tab from silently overwriting another's changes.
      const query = row
        ? supabase.from("memorials").update(values).eq("id", row.id).eq("updated_at", row.updated_at)
        : supabase.from("memorials").insert({ ...values, slug: slugify(values.name) });
      const { data, error } = await query.select("slug").maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("This page changed somewhere else. Reload it, then make your edits again.");

      // delete photos that were removed or replaced
      const keep = new Set([photo_path, ...gallery.map((g) => g.path)]);
      const old = [row?.photo_path, ...(row?.gallery ?? []).map((g) => g.path)];
      const stale = old.filter((p) => p && !p.startsWith("/") && !keep.has(p));
      if (stale.length) await bucket.remove(stale);

      router.push(`/memorial/${data.slug}`);
      router.refresh();
    } catch (err) {
      if (uploaded.length) await bucket.remove(uploaded);
      setError(err.message || "Couldn't save. Please try again.");
      setBusy(false);
    }
  }

  async function deletePage() {
    if (!window.confirm(`Delete ${row.name}'s memorial and its photos? This can't be undone.`)) return;
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.from("memorials").delete().eq("id", row.id);
    if (error) {
      setError(error.message);
      return setBusy(false);
    }
    const paths = [row.photo_path, ...(row.gallery ?? []).map((g) => g.path)].filter((p) => p && !p.startsWith("/"));
    if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths);
    router.push("/");
    router.refresh();
  }

  const src = (photo) => photo.preview || photoUrl(photo.path);

  return (
    <form onSubmit={save} className="space-y-6">
      <h1 className="font-serif text-3xl md:text-4xl">{row ? "Edit memorial" : "Create a memorial"}</h1>

      <fieldset className="card space-y-4 p-5">
        <h2 className="font-serif text-2xl">About them</h2>
        {input("name", "Full name", 120, { required: true })}
        {input("headstone_text", "Name as written on the headstone (for the scanner)", 200)}
        <div className="grid gap-4 sm:grid-cols-2">
          {input("born", "Born (year or date)", 40)}
          {input("died", "Died (year or date)", 40)}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {form.portrait && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src(form.portrait)} alt="Portrait preview" className="h-20 w-20 rounded-full object-cover" />
          )}
          <label className="block">
            Portrait
            <input type="file" accept="image/*" onChange={(e) => addPhotos(e, true)} className="mt-1 block text-sm" />
          </label>
          {form.portrait && (
            <button type="button" className={small} onClick={() => set({ portrait: null })}>Remove portrait</button>
          )}
        </div>
      </fieldset>

      <fieldset className="card space-y-4 p-5">
        <h2 className="font-serif text-2xl">Sections</h2>
        {form.sections.map((s, i) => (
          <div key={s.id} className="space-y-2 rounded-2xl bg-forest-900/70 p-4">
            <input aria-label="Section title" placeholder="Section title" maxLength={80} value={s.title} onChange={(e) => editSection(s.id, { title: e.target.value })} className={field} />
            <textarea aria-label={`${s.title || "Section"} text`} placeholder="Write here…" rows={5} maxLength={8000} value={s.body} onChange={(e) => editSection(s.id, { body: e.target.value })} className={field} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={small} disabled={i === 0} onClick={() => moveSection(i, -1)}>Move up</button>
              <button type="button" className={small} disabled={i === form.sections.length - 1} onClick={() => moveSection(i, 1)}>Move down</button>
              <button type="button" className={small} onClick={() => { if (!s.body.trim() || window.confirm("Remove this section and its text?")) set({ sections: form.sections.filter((x) => x.id !== s.id) }); }}>Remove</button>
            </div>
          </div>
        ))}
        {form.sections.length < 20 && (
          <button type="button" className={small} onClick={() => set({ sections: [...form.sections, { id: uid(), title: "", body: "" }] })}>Add section</button>
        )}
      </fieldset>

      <fieldset className="card space-y-4 p-5">
        <h2 className="font-serif text-2xl">Photos</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {form.gallery.map((g) => (
            <div key={g.key} className="space-y-2 rounded-2xl bg-forest-900/70 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src(g)} alt={g.caption || "Gallery photo"} className="aspect-video w-full rounded-xl object-cover" />
              <input aria-label="Photo caption" placeholder="Caption (optional)" maxLength={200} value={g.caption} onChange={(e) => set({ gallery: form.gallery.map((x) => (x.key === g.key ? { ...x, caption: e.target.value } : x)) })} className={field} />
              <button type="button" className={small} onClick={() => set({ gallery: form.gallery.filter((x) => x.key !== g.key) })}>Remove photo</button>
            </div>
          ))}
        </div>
        <label className="block">
          Add photos (up to 30)
          <input type="file" accept="image/*" multiple onChange={(e) => addPhotos(e, false)} className="mt-1 block text-sm" />
        </label>
      </fieldset>

      <fieldset className="card space-y-4 p-5">
        <h2 className="font-serif text-2xl">Grave location</h2>
        {input("cemetery", "Cemetery", 160)}
        <div className="grid grid-cols-3 gap-3">
          {input("section", "Section", 40)}
          {input("lot", "Lot", 40)}
          {input("plot", "Plot", 40)}
        </div>
        <p className="text-sm text-sand-200">Zoom in and tap the grave to place the pin.</p>
        <LeafletMap lat={form.lat} lng={form.lng} onPick={(lat, lng) => set({ lat, lng })} label="Choose the grave location" className="h-72 rounded-2xl" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={small} onClick={useMyLocation}>Use my current location</button>
          {form.lat != null && (
            <button type="button" className={small} onClick={() => set({ lat: null, lng: null })}>Remove pin</button>
          )}
        </div>
      </fieldset>

      <div className="card space-y-4 p-5">
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={form.published} onChange={(e) => set({ published: e.target.checked })} className="mt-1 h-5 w-5" />
          <span>Make this page public. Anyone can then find and read it, and ask the assistant about it.</span>
        </label>
        {error && <p role="alert" className="rounded-xl bg-sand-200 px-4 py-3 text-forest-950">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={busy} className="rounded-full bg-sand-200 px-8 py-3 font-medium text-forest-950 shadow-sandcard disabled:opacity-50">
            {busy ? "Saving…" : "Save"}
          </button>
          <button type="button" disabled={busy} className={small} onClick={() => router.back()}>Cancel</button>
          {row && (
            <button type="button" disabled={busy} className={`${small} ml-auto`} onClick={deletePage}>Delete page</button>
          )}
        </div>
      </div>
    </form>
  );
}
