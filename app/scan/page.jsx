import Header from "@/components/Header";
import GraveScanner from "@/components/GraveScanner";
import { listMemorials } from "@/lib/memorials";

export const dynamic = "force-dynamic";

export const metadata = { title: "Scan a grave · Memoriam" };

export default async function ScanPage() {
  const memorials = await listMemorials();
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-8 md:px-8 md:pt-12">
        <GraveScanner memorials={memorials} />
      </main>
    </>
  );
}
