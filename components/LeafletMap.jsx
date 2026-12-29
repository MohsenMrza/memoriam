"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

const DEFAULT_VIEW = [43.9, -78.86]; // Oshawa area

// Street map with one grave marker. Pass onPick to let the user place the pin.
export default function LeafletMap({ lat, lng, onPick, label, className }) {
  const el = useRef(null);
  const state = useRef({});
  const pick = useRef(onPick);
  pick.current = onPick;

  function placeMarker() {
    const { L, map, position } = state.current;
    if (!map) return;
    state.current.marker?.remove();
    state.current.marker = null;
    if (position) {
      state.current.marker = L.circleMarker(position, {
        radius: 10, color: "#f4ecd9", weight: 4, fillColor: "#10503b", fillOpacity: 1,
      }).addTo(map);
    }
  }

  const position = lat != null && lng != null ? [lat, lng] : null;
  state.current.position = position;

  useEffect(() => {
    let cancelled = false;
    import("leaflet").then(({ default: L }) => {
      if (cancelled) return;
      const start = state.current.position;
      const map = L.map(el.current, { scrollWheelZoom: false }).setView(start || DEFAULT_VIEW, start ? 17 : 10);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      map.on("click", (e) => pick.current?.(+e.latlng.lat.toFixed(6), +e.latlng.wrap().lng.toFixed(6)));
      Object.assign(state.current, { L, map });
      placeMarker();
    });
    return () => {
      cancelled = true;
      state.current.map?.remove();
      state.current.map = null;
      state.current.marker = null;
    };
  }, []);

  useEffect(() => {
    placeMarker();
    const { map, position } = state.current;
    if (map && position && !map.getBounds().contains(position)) map.setView(position, 17);
  }, [lat, lng]);

  return <div ref={el} aria-label={label} className={`isolate z-0 ${className || ""}`} />;
}
