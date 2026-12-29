// Writes supabase/import-demo.sql so the old demo pages can become editable pages.
// Usage: node scripts/make-import-sql.mjs you@example.com
import { writeFileSync, readFileSync } from "fs";

const email = process.argv[2];
if (!email) throw new Error("Pass the email you signed up with.");
const source = readFileSync(new URL("../data/memorials.js", import.meta.url), "utf8");
const { memorials } = await import("data:text/javascript," + encodeURIComponent(source));

const q = (v) => `'${String(v ?? "").replace(/'/g, "''")}'`;
const owner = `(select id from auth.users where email = ${q(email.toLowerCase())})`;

const rows = memorials.map(
  (m) => `insert into public.memorials (slug, owner_id, name, headstone_text, born, died, photo_path, cemetery, section, plot, sections, published)
values (${q(m.id)}, ${owner}, ${q(m.name)}, ${q(m.headstoneText)}, ${q(m.born)}, ${q(m.died)}, ${m.photo ? q(m.photo) : "null"}, ${q(m.cemetery)}, ${q(m.section)}, ${q(m.plot)}, ${q(JSON.stringify(m.sections))}::jsonb, false)
on conflict (slug) do nothing;`
);
writeFileSync(new URL("../supabase/import-demo.sql", import.meta.url), rows.join("\n\n") + "\n");
console.log(`Wrote supabase/import-demo.sql (${rows.length} pages, imported as private drafts).`);
