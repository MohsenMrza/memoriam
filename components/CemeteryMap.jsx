import LeafletMap from "./LeafletMap";
import { graveLabel } from "@/lib/memorial-shape";

export default function CemeteryMap({ memorial }) {
  const hasPin = memorial.lat != null && memorial.lng != null;
  return (
    <section
      aria-label="Cemetery map"
      className="flex h-full flex-col rounded-3xl border-4 border-sand-200 bg-forest-950 shadow-card"
    >
      <div className="relative min-h-[280px] flex-1 overflow-hidden rounded-t-[1.2rem]">
        {hasPin ? (
          <LeafletMap
            lat={memorial.lat}
            lng={memorial.lng}
            label={`Map showing the grave of ${memorial.name}`}
            className="absolute inset-0"
          />
        ) : (
          <p className="grid h-full min-h-[280px] place-items-center px-6 text-center text-sand-300">
            The grave location hasn&apos;t been pinned on the map yet.
          </p>
        )}
      </div>
      <div className="rounded-b-[1.2rem] bg-sand-200 px-4 py-3 text-forest-950">
        <p className="font-serif text-lg leading-tight">{graveLabel(memorial) || "Grave details not added"}</p>
        <p className="text-xs text-sand-500">{memorial.cemetery}</p>
        {hasPin && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${memorial.lat},${memorial.lng}`}
            target="_blank"
            rel="noreferrer"
            className="text-sm underline"
          >
            Get directions
          </a>
        )}
      </div>
    </section>
  );
}
