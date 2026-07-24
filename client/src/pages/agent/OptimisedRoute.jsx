import { useEffect, useMemo, useState } from "react";
import { loadItems } from "../../utils/localDb";
import { getUser } from "../../utils/role";

export default function OptimisedRoute() {
  const [items, setItems] = useState([]);
  const user = getUser();

  useEffect(() => {
    setItems(loadItems());
  }, []);

  const stops = useMemo(() => {
    const myEmail = user?.email || "";

    return items
      .filter((x) => {
        // ✅ Only my assigned pickups
        if (!myEmail) return false;
        if ((x.assignedAgentEmail || "") !== myEmail) return false;

        // ✅ statuses you want to drive to
        const st = x.status || "Assigned";
        return ["Assigned", "Pending", "Scheduled"].includes(st);
      })
      .map((x) => ({
        id: x.id,
        title: x.title || x.category || "Pickup",
        pickupAddress: x.pickupAddress || "",
        status: x.status || "Assigned",
      }))
      .filter((x) => x.pickupAddress.trim().length > 0);
  }, [items, user?.email]);

  const openRouteInGoogleMaps = () => {
    if (stops.length < 2) {
      alert("Need at least 2 pickup addresses to create a route.");
      return;
    }

    const origin = stops[0].pickupAddress;
    const destination = stops[stops.length - 1].pickupAddress;
    const waypoints = stops.slice(1, -1).map((s) => s.pickupAddress).join("|");

    let url =
      `https://www.google.com/maps/dir/?api=1` +
      `&origin=${encodeURIComponent(origin)}` +
      `&destination=${encodeURIComponent(destination)}` +
      `&travelmode=driving`;

    if (waypoints.length > 0) {
      url += `&waypoints=${encodeURIComponent(waypoints)}`;
    }

    window.open(url, "_blank");
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-2xl font-extrabold">Optimised Route</div>
        <div className="text-sm opacity-70">
          Generates Google Maps route for pickups assigned to you.
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body">
          <div className="card-title">Stops ({stops.length})</div>

          {stops.length === 0 ? (
            <div className="mt-3 text-sm opacity-70">
              No assigned pickups with valid pickup address found.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {stops.map((s, idx) => (
                <div
                  key={s.id}
                  className="rounded-2xl border border-base-300 bg-base-200/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold">
                      Stop {idx + 1}: {s.title}
                    </div>
                    <div className="text-xs opacity-70">{s.status}</div>
                  </div>
                  <div className="text-sm opacity-80 mt-1">{s.pickupAddress}</div>
                </div>
              ))}
            </div>
          )}

          <button
            className="btn btn-primary mt-5 w-full"
            onClick={openRouteInGoogleMaps}
            disabled={stops.length < 2}
            title={stops.length < 2 ? "Need at least 2 stops for a route" : ""}
          >
            Open Multi-Stop Route in Google Maps
          </button>

          {stops.length === 1 && (
            <div className="mt-2 text-xs opacity-60">
              Only 1 stop found. Assign at least 2 pickups to generate a route.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
