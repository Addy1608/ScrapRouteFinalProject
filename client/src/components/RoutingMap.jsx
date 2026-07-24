import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/**
 * OpenStreetMap tiles (free). Polylines: primary = optimized A* path, secondary = faint alternatives.
 */
export default function RoutingMap({
  markers = [],
  primaryLatLngs = [],
  secondaryLatLngs = [],
  height = 280,
  className = "",
  watchUser = false,
  onLivePosition,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef([]);
  const liveLayerRef = useRef(null);
  const watchIdRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { scrollWheelZoom: true }).setView([20.5937, 78.9629], 5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;
    return () => {
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    layersRef.current.forEach((l) => {
      try {
        map.removeLayer(l);
      } catch {
        void 0;
      }
    });
    layersRef.current = [];

    if (secondaryLatLngs?.length) {
      secondaryLatLngs.forEach((line) => {
        if (!line?.length) return;
        const poly = L.polyline(
          line.map((p) => [p.lat, p.lng]),
          { color: "#94a3b8", weight: 4, opacity: 0.35 }
        );
        poly.addTo(map);
        layersRef.current.push(poly);
      });
    }

    if (primaryLatLngs?.length) {
      const poly = L.polyline(
        primaryLatLngs.map((p) => [p.lat, p.lng]),
        { color: "#059669", weight: 7, opacity: 0.92, lineJoin: "round" }
      );
      poly.addTo(map);
      layersRef.current.push(poly);
    }

    const bounds = [];
    markers.forEach((m) => {
      let fill = "#10b981";
      let radius = 8;
      let weight = 2;
      let color = "#fff";
      
      if (m.kind === "you") {
        fill = "#2563eb";
        radius = 10;
      } else if (m.kind === "agent") {
        fill = "#ea580c";
        radius = 10;
      } else if (m.kind === "live-agent") {
        // Swiggy-style live agent with pulsing effect
        fill = "#10b981";  // Green for live agent
        radius = 14;      // Larger for visibility
        weight = 3;       // Thicker border
        color = "#fff";
      } else if (m.kind === "start") {
        fill = "#dc2626";  // Red for start point
        radius = 12;
      } else if (m.kind === "destination") {
        fill = "#2563eb";  // Blue for destination
        radius = 12;
      }
      
      let marker;
      
      // Use box markers for start and destination points
      if (m.kind === "live-agent" || m.kind === "destination") {
        // Create box/rectangle markers for start and destination
        const icon = L.divIcon({
          className: 'custom-box-marker',
          html: `<div style="
            background-color: ${fill};
            color: white;
            border: 3px solid ${color};
            border-radius: 8px;
            padding: 8px 12px;
            font-size: 12px;
            font-weight: bold;
            white-space: nowrap;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
            ${m.kind === "live-agent" ? "animation: pulse 2s infinite;" : ""}
          ">
            ${m.kind === "live-agent" ? "START" : "DESTINATION"}
          </div>`,
          iconSize: [100, 40],
          iconAnchor: [50, 20]
        });
        
        marker = L.marker([m.lat, m.lng], { icon });
      } else {
        // Use circle markers for other points
        marker = L.circleMarker([m.lat, m.lng], {
          radius,
          color: color,
          weight: weight,
          fillColor: fill,
          fillOpacity: 1,
        });
      }
      
      if (m.label) marker.bindPopup(m.label);
      marker.addTo(map);
      layersRef.current.push(marker);
      bounds.push([m.lat, m.lng]);
    });

    (primaryLatLngs || []).forEach((p) => bounds.push([p.lat, p.lng]));
    (secondaryLatLngs || []).flat().forEach((p) => {
      if (p?.lat != null && p?.lng != null) bounds.push([p.lat, p.lng]);
    });

    if (bounds.length) {
      try {
        map.fitBounds(bounds, { padding: [28, 28], maxZoom: 16 });
      } catch {
        void 0;
      }
    }
  }, [markers, primaryLatLngs, secondaryLatLngs]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !watchUser) return;

    if (!navigator.geolocation) return;

    if (watchIdRef.current != null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        onLivePosition?.({ lat, lng, accuracy: pos.coords.accuracy });

        if (liveLayerRef.current) {
          map.removeLayer(liveLayerRef.current);
          liveLayerRef.current = null;
        }
        const m = L.circleMarker([lat, lng], {
          radius: 11,
          color: "#1e40af",
          weight: 3,
          fillColor: "#3b82f6",
          fillOpacity: 0.85,
        });
        m.bindPopup("Your position (browser GPS)");
        m.addTo(map);
        liveLayerRef.current = m;
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 20000 }
    );

    return () => {
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (liveLayerRef.current && mapRef.current) {
        try {
          mapRef.current.removeLayer(liveLayerRef.current);
        } catch {
          void 0;
        }
        liveLayerRef.current = null;
      }
    };
  }, [watchUser, onLivePosition]);

  return (
    <div
      ref={containerRef}
      className={`rounded-2xl border border-base-300 overflow-hidden z-0 ${className}`}
      style={{ height, width: "100%" }}
    />
  );
}
