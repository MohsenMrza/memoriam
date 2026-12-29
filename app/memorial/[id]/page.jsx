import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import ProfileCard from "@/components/ProfileCard";
import BioAccordion from "@/components/BioAccordion";
import CemeteryMap from "@/components/CemeteryMap";
import MemorialChat from "@/components/MemorialChat";
import PhotoGallery from "@/components/PhotoGallery";
import { getMemorial } from "@/lib/memorials";
import { years } from "@/lib/memorial-shape";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const m = await getMemorial(params.id);
  if (!m) return { title: "Memorial not found" };
  return {
    title: `${m.name}${years(m) ? ` (${years(m)})` : ""} · Memoriam`,
    description: `A memorial page remembering ${m.name}.`,
  };
}

export default async function MemorialPage({ params }) {
  const memorial = await getMemorial(params.id);
  if (!memorial) notFound();

  return (
    <>
      <Header />
      {/*
        Mobile:  profile → bio → photos → map → chat (stacked, full width)
        Laptop:  map | chat side by side
      */}
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 pt-6 md:space-y-8 md:px-8 md:pt-10">
        {memorial.isOwner && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-forest-950/70 px-5 py-3">
            <p className="text-sm text-sand-200">
              {memorial.published ? "This page is public." : "Draft: only you can see this page."}
            </p>
            <Link
              href={`/memorial/${memorial.id}/edit`}
              className="rounded-full bg-sand-200 px-5 py-2 text-sm font-medium text-forest-950"
            >
              Edit page
            </Link>
          </div>
        )}
        <ProfileCard memorial={memorial} />
        {memorial.sections.length > 0 && <BioAccordion sections={memorial.sections} />}
        <PhotoGallery photos={memorial.gallery} name={memorial.name} />
        <div className="grid gap-6 md:gap-8 lg:grid-cols-2">
          <CemeteryMap memorial={memorial} />
          <MemorialChat memorial={memorial} />
        </div>
      </main>
    </>
  );
}
