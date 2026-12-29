import { notFound, redirect } from "next/navigation";
import Header from "@/components/Header";
import MemorialEditor from "@/components/MemorialEditor";
import { isConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit memorial · Memoriam" };

export default async function EditMemorialPage({ params }) {
  if (!isConfigured) redirect("/login");
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?next=${encodeURIComponent(`/memorial/${params.id}/edit`)}`);

  const { data: row } = await supabase
    .from("memorials")
    .select("*")
    .eq("slug", params.id)
    .eq("owner_id", auth.user.id)
    .maybeSingle();
  if (!row) notFound();

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8">
        <MemorialEditor userId={auth.user.id} row={row} />
      </main>
    </>
  );
}
