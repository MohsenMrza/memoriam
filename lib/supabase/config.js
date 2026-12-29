export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// Without these the site shows the read-only demo pages in data/memorials.js.
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const PHOTO_BUCKET = "memorial-photos";
