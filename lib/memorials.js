// Server-side reads. Permissions are enforced by the database.
import { memorials as demo } from "@/data/memorials";
import { isConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
import { toMemorial } from "./memorial-shape";

export async function listMemorials() {
  if (!isConfigured) return demo.map(toMemorial);
  const { data, error } = await createClient()
    .from("memorials")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return data.map(toMemorial);
}

export async function getMemorial(slug) {
  if (typeof slug !== "string") return null;
  if (!isConfigured) {
    const found = demo.find((m) => m.id === slug);
    return found ? { ...toMemorial(found), isOwner: false } : null;
  }
  const supabase = createClient();
  const { data, error } = await supabase.from("memorials").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const { data: auth } = await supabase.auth.getUser();
  return { ...toMemorial(data), isOwner: auth.user?.id === data.owner_id };
}
