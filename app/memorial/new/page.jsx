import { redirect } from "next/navigation";
import Header from "@/components/Header";
import MemorialEditor from "@/components/MemorialEditor";
import { isConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create a memorial · Memoriam" };

export default async function NewMemorialPage() {
  if (!isConfigured) redirect("/login");
  const { data } = await createClient().auth.getUser();
  if (!data.user) redirect("/login?next=/memorial/new");
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8">
        <MemorialEditor userId={data.user.id} />
      </main>
    </>
  );
}
