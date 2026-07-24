import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import NotificationButton from "../../components/NotificationButton";
import RoutingMap from "../../components/RoutingMap";
import { getUploadImageList } from "../../utils/uploadImages";
import {
  buildOptimizedPolyline,
  buildStraightPolyline,
  nearestNeighborOrder,
} from "../../utils/astarRoute";
import {
  geocodeAddress,
  googleMapsPlaceUrl,
  formatLatLng,
} from "../../utils/geoApi";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const TABS = {
  PICKUPS: "PICKUPS",
  ROUTE: "ROUTE",
  PROFILE: "PROFILE",
};

export default function FADashboard() {
  const [tab, setTab] = useState(TABS.PICKUPS);
  const [items, setItems] = useState([]);
  const user = getUserFromLS();
  const token = user?.token || "";

  const fetchAssignedPickups = async () => {
    if (!token || !user?.email) return;
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/uploads`);
      const all = Array.isArray(data) ? data : [];
      setItems(all);
    } catch (error) {
      console.error("Failed to fetch assigned pickups", error);
    }
  };

  useEffect(() => {
    fetchAssignedPickups();
  }, [token, user?.email]);

  // ✅ MY assigned pickups (important!)
  const myPickups = useMemo(() => {
    const myEmail = user?.email || "";
    if (!myEmail) return [];

    return items.filter((x) => (x.assignedAgentEmail || "") === myEmail);
  }, [items, user?.email]);

  const assignedActive = useMemo(() => {
    return myPickups.filter((x) =>
      ["assigned", "pending", "scheduled", "verified"].includes(
        String(x.status || "pending").toLowerCase()
      )
    );
  }, [myPickups]);

  const stats = useMemo(() => {
    return {
      total: myPickups.length,
      pending: myPickups.filter((x) =>
        ["assigned", "pending", "verified"].includes(
          String(x.status || "pending").toLowerCase()
        )
      ).length,
      scheduled: myPickups.filter((x) => String(x.status || "").toLowerCase() === "scheduled")
        .length,
      completed: myPickups.filter((x) => String(x.status || "").toLowerCase() === "completed")
        .length,
    };
  }, [myPickups]);

  const [notification, setNotification] = useState(null);

  const updateStatus = async (id, status) => {
    try {
      let response;
      
      if (status === "scheduled") {
        response = await axios.put(`${API_BASE_URL}/api/auth/schedule-pickup/${id}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else if (status === "completed") {
        response = await axios.put(`${API_BASE_URL}/api/auth/complete-pickup/${id}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      
      // Show popup notification if available
      if (response?.data?.notification) {
        setNotification(response.data.notification);
        
        // Auto-hide notification after duration
        setTimeout(() => {
          setNotification(null);
        }, response.data.notification.duration || 3000);
      }
      
      // Refresh pickups
      await fetchAssignedPickups();
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to update pickup status");
    }
  };

  const logout = () => {
    localStorage.removeItem("userInfo");
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      {/* Popup Notification */}
      {notification && notification.show && (
        <div className="fixed top-4 right-4 z-50 animate-pulse">
          <div className={`bg-white rounded-lg shadow-lg border-l-4 p-4 max-w-sm ${
            notification.type === 'success' ? 'border-green-500' : 'border-red-500'
          }`}>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                {notification.type === 'success' ? (
                  <svg className="h-5 w-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-gray-900">
                  {notification.title}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {notification.message}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <div className="flex gap-6 items-stretch">
        {/* Sidebar */}
        <aside className="w-72 shrink-0 h-[calc(100vh-3rem)]">
          <div className="h-full bg-emerald-700 text-white rounded-2xl shadow-sm border border-emerald-800/20 flex flex-col">
            <div className="p-5 border-b border-white/15">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-white/15 grid place-items-center text-lg">
                  ♻️
                </div>
                <div>
                  <div className="text-lg font-extrabold leading-5">ScrapRoute</div>
                  <div className="text-xs opacity-90">Field Agent</div>
                </div>
              </div>
            </div>

            <div className="p-4 space-y-2 flex-1">
              <SideBtn active={tab === TABS.PICKUPS} onClick={() => setTab(TABS.PICKUPS)}>
                Assigned Pickups
              </SideBtn>
              <SideBtn active={tab === TABS.ROUTE} onClick={() => setTab(TABS.ROUTE)}>
                Optimised Route
              </SideBtn>
              <SideBtn active={tab === TABS.PROFILE} onClick={() => setTab(TABS.PROFILE)}>
                Profile
              </SideBtn>
            </div>

            <div className="p-4 border-t border-white/15">
              <div className="rounded-2xl bg-white/10 p-4">
                <div className="text-sm font-bold">{user?.name || "Agent"}</div>
                <div className="text-xs opacity-90">{user?.email || "—"}</div>
                <div className="text-xs opacity-90 mt-1">Role: FIELD AGENT</div>
              </div>

              <button
                onClick={logout}
                className="mt-3 w-full rounded-xl py-2 text-sm font-semibold bg-white/10 hover:bg-white/15 border border-white/20"
              >
                Logout
              </button>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1">
          {/* Header + Dashboard Stats */}
          <div className="flex justify-between items-center gap-3 mb-6 bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-slate-800">{tabTitle(tab)}</h1>
              <p className="text-slate-500 text-sm">Welcome, {user?.name || "Agent"}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <NotificationButton />
              <div className="hidden md:flex gap-3">
                <MiniStat label="Total" value={stats.total} />
                <MiniStat label="Pending" value={stats.pending} />
                <MiniStat label="Scheduled" value={stats.scheduled} />
                <MiniStat label="Completed" value={stats.completed} />
              </div>
            </div>
          </div>

          {tab === TABS.PICKUPS && (
            <AssignedPickups items={myPickups} onUpdateStatus={updateStatus} />
          )}

          {tab === TABS.ROUTE && <OptimisedRoute items={assignedActive} token={token} />}

          {tab === TABS.PROFILE && <AgentProfile user={user} stats={stats} />}
        </main>
      </div>
    </div>
  );
}

/* ===================== Assigned Pickups ===================== */

function AssignedPickups({ items, onUpdateStatus }) {
  const active = (items || []).filter((x) => String(x.status || "").toLowerCase() !== "completed");
  const completed = (items || []).filter(
    (x) => String(x.status || "").toLowerCase() === "completed"
  );

  return (
    <Card title="My Assigned Pickups">
      {(items || []).length === 0 ? (
        <Empty text="No pickups assigned to you yet. Ask Vendor to assign pickups." />
      ) : (
        <>
          {active.length > 0 && (
            <div className="space-y-3">
              {active.map((x) => (
                <PickupCard key={x._id} item={x} onUpdateStatus={onUpdateStatus} />
              ))}
            </div>
          )}

          {completed.length > 0 && (
            <div className="pt-6">
              <div className="text-sm font-bold text-slate-700 mb-3">Completed</div>
              <div className="space-y-3">
                {completed.map((x) => (
                  <PickupCard key={x._id} item={x} onUpdateStatus={onUpdateStatus} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

function PickupCard({ item, onUpdateStatus }) {
  const title = item.title || item.category || "Pickup";
  const address = item.pickupAddress || "No pickup address provided";
  const status = item.status || "pending";
  const imgs = getUploadImageList(item);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 hover:bg-slate-50">
      {imgs.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {imgs.map((src, idx) => (
            <div key={`${item._id}-fa-${idx}`} className="aspect-square rounded-xl overflow-hidden border border-slate-200">
              <img src={src} alt="" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      ) : null}
      <div className="flex justify-between items-start gap-3">
      <div className="min-w-0 flex-1">
        <div className="font-bold text-slate-800">
          {title} · <span className="text-slate-500">ID: {item._id}</span>
        </div>

        <div className="text-sm text-slate-600 mt-1">📍 {address}</div>
        {item.contactPhone ? (
          <div className="text-sm text-slate-600 mt-1">
            📞 Seller:{" "}
            <a className="link link-primary" href={`tel:${item.contactPhone}`}>
              {item.contactPhone}
            </a>
          </div>
        ) : null}

        <div className="text-xs text-slate-500 mt-2 space-y-1">
          <div>Vendor: {item.acceptedByVendorName || "—"}</div>
          <div>Assigned At: {item.assignedAt ? new Date(item.assignedAt).toLocaleString() : "—"}</div>
          <div>Scheduled At: {item.scheduledAt ? new Date(item.scheduledAt).toLocaleString() : "—"}</div>
          <div>Completed At: {item.completedAt ? new Date(item.completedAt).toLocaleString() : "—"}</div>
        </div>
      </div>

      <div className="flex flex-col items-end gap-2">
        {String(status).toLowerCase() === "completed" && (
          <span className={`badge ${badgeClass(status)}`}>{status}</span>
        )}

        {String(status).toLowerCase() === "pending" && (
          <div className="flex gap-2">
            <button
              className="btn btn-xs btn-outline"
              onClick={() => onUpdateStatus(item._id, "scheduled")}
            >
              Schedule
            </button>
            <button
              className="btn btn-xs btn-success text-white"
              onClick={() => onUpdateStatus(item._id, "completed")}
            >
              Complete
            </button>
          </div>
        )}

        {String(status).toLowerCase() === "scheduled" && (
          <div className="flex gap-2">
            <span className={`badge ${badgeClass("scheduled")}`}>Scheduled</span>
            <button
              className="btn btn-xs btn-success text-white"
              onClick={() => onUpdateStatus(item._id, "completed")}
            >
              Complete
            </button>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

/* ===================== Optimised Route ===================== */

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function OptimisedRoute({ items, token }) {
  const stops = useMemo(
    () =>
      (items || [])
        .map((x) => ({
          id: x._id,
          title: x.title || x.category || "Pickup",
          pickupAddress: (x.pickupAddress || "").trim(),
          status: x.status || "pending",
        }))
        .filter((x) => x.pickupAddress.length > 0),
    [items]
  );

  const [resolved, setResolved] = useState([]);
  const [primaryLine, setPrimaryLine] = useState([]);
  const [secondaryLines, setSecondaryLines] = useState([]);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoErr, setGeoErr] = useState("");
  const [agentStartAddress, setAgentStartAddress] = useState("");
  const lastLivePostRef = useRef(0);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAgentStartAddress((data.address || "").trim());
      } catch {
        void 0;
      }
    })();
  }, [token]);

  const pushLiveLocation = useCallback(
    async ({ lat, lng }) => {
      const now = Date.now();
      if (now - lastLivePostRef.current < 10000) return;
      lastLivePostRef.current = now;
      try {
        await axios.put(
          `${API_BASE_URL}/api/auth/live-location`,
          { lat, lng },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } catch {
        void 0;
      }
    },
    [token]
  );

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!token || stops.length === 0) {
        setResolved([]);
        setPrimaryLine([]);
        setSecondaryLines([]);
        return;
      }
      setGeoLoading(true);
      setGeoErr("");
      const out = [];
      try {
        for (let i = 0; i < stops.length; i++) {
          if (cancelled) return;
          const s = stops[i];
          const geo = await geocodeAddress(s.pickupAddress, token);
          await sleep(800);
          if (!geo) {
            out.push({ ...s, lat: null, lng: null, displayName: "" });
          } else {
            out.push({
              ...s,
              lat: geo.lat,
              lng: geo.lng,
              displayName: geo.displayName,
            });
          }
        }
        if (cancelled) return;
        setResolved(out);

        const withCoords = out.filter((x) => x.lat != null && x.lng != null).map((x) => ({
          ...x,
          pt: { lat: x.lat, lng: x.lng },
        }));

        // Add agent's starting location as the first point in the route
        let allPoints = [...withCoords];
        let agentPoint = null;
        
        if (agentStartAddress) {
          try {
            const agentGeo = await geocodeAddress(agentStartAddress, token);
            if (agentGeo) {
              agentPoint = {
                id: 'agent-start',
                title: 'Agent Start Location',
                pickupAddress: agentStartAddress,
                lat: agentGeo.lat,
                lng: agentGeo.lng,
                displayName: agentGeo.displayName,
                pt: { lat: agentGeo.lat, lng: agentGeo.lng }
              };
              allPoints = [agentPoint, ...withCoords];
            }
          } catch (error) {
            console.error('Failed to geocode agent address:', error);
          }
        }

        if (allPoints.length < 2) {
          setPrimaryLine([]);
          setSecondaryLines(withCoords.length ? [buildStraightPolyline(withCoords.map((w) => w.pt))] : []);
          return;
        }

        const pts = allPoints.map((w) => w.pt);
        const orderIdx = nearestNeighborOrder(pts);
        const orderedPts = orderIdx.map((i) => pts[i]);
        const primary = buildOptimizedPolyline(orderedPts);
        const faint = buildStraightPolyline(pts);
        setPrimaryLine(primary);
        setSecondaryLines([faint]);
      } catch (e) {
        if (!cancelled) setGeoErr(e?.response?.data?.message || e?.message || "Geocoding failed");
      } finally {
        if (!cancelled) setGeoLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [stops, token]);

  const markers = useMemo(
    () =>
      resolved
        .filter((x) => x.lat != null && x.lng != null)
        .map((x, idx) => ({
          lat: x.lat,
          lng: x.lng,
          kind: "pickup",
          label: `${idx + 1}. ${x.title}<br/>${formatLatLng(x.lat, x.lng)}`,
        })),
    [resolved]
  );

  const openRouteInGoogleMaps = () => {
    const home = (agentStartAddress || "").trim();
    if (!home) {
      alert(
        "Set your base address in Profile (saved in MongoDB). Google Maps will start the route from there."
      );
      return;
    }
    const withCoords = resolved.filter(
      (x) => x.lat != null && x.lng != null && String(x.pickupAddress || "").trim()
    );
    if (withCoords.length < 1) {
      alert("Wait for geocoding to finish, or add pickup addresses on uploads.");
      return;
    }
    const pts = withCoords.map((x) => ({ lat: x.lat, lng: x.lng }));
    const orderIdx = nearestNeighborOrder(pts);
    const orderedRows = orderIdx.map((i) => withCoords[i]);
    const pickupsOrdered = orderedRows.map((x) => String(x.pickupAddress).trim());
    const dest = pickupsOrdered[pickupsOrdered.length - 1];
    let url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(home)}&destination=${encodeURIComponent(dest)}&travelmode=driving`;
    if (pickupsOrdered.length > 1) {
      url += `&waypoints=${encodeURIComponent(pickupsOrdered.slice(0, -1).join("|"))}`;
    }
    window.open(url, "_blank");
  };

  const copyAgentPack = async () => {
    const ok = resolved.filter((x) => x.lat != null && x.lng != null);
    if (!ok.length) return;
    
    let t = `ScrapRoute - Optimized Delivery Route\n`;
    t += `=====================================\n\n`;
    
    // Add agent starting location
    if (agentStartAddress) {
      t += `START: Agent Location\n`;
      t += `   ${agentStartAddress}\n\n`;
    }
    
    // Add pickup stops in optimized order
    const pts = ok.map((x) => ({ lat: x.lat, lng: x.lng }));
    const orderIdx = nearestNeighborOrder(pts);
    const orderedStops = orderIdx.map((i) => ok[i]);
    
    t += `DELIVERY STOPS (${orderedStops.length}):\n`;
    orderedStops.forEach((x, i) => {
      t += `${i + 1}. ${x.title}\n`;
      t += `   Address: ${x.pickupAddress}\n`;
      t += `   Coordinates: ${formatLatLng(x.lat, x.lng)}\n\n`;
    });
    
    t += `INSTRUCTIONS:\n`;
    t += `1. Start from your agent location\n`;
    t += `2. Visit stops in the numbered order above\n`;
    t += `3. Use "Open Google Maps" button for turn-by-turn navigation\n\n`;
    
    t += `Google Maps (optimized order): Use "Open Google Maps" in the app\n`;
    t += `Free OSM: OpenStreetMap uses the same coordinates for directions\n`;
    
    try {
      await navigator.clipboard.writeText(t);
      alert("Complete route summary copied - includes start location and optimized stops!");
    } catch {
      alert(t);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
      <h2 className="text-lg font-bold text-slate-800">Optimised route</h2>
      <p className="text-xs text-slate-500">
        OpenStreetMap (free) + nearest-neighbour stop order + A* path segments (visual guide, not paid
        routing). <span className="font-semibold text-emerald-700">Green</span> = optimised path,{" "}
        <span className="font-semibold text-slate-500">Grey</span> = straight lines in listing order.
      </p>

      {stops.length === 0 ? (
        <Empty text="No valid pickup addresses found for your assigned pickups." />
      ) : (
        <>
          {geoLoading && <div className="text-sm text-slate-500">Geocoding stops (OSM Nominatim via server)…</div>}
          {geoErr && <div className="text-sm text-red-600">{geoErr}</div>}

          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
            Keep this tab open and allow location — your GPS is saved to MongoDB every ~10s so the seller can
            see you on Pickup status.
          </p>

          <div className="rounded-2xl overflow-hidden border border-slate-200">
            <RoutingMap
              height={320}
              markers={markers}
              primaryLatLngs={primaryLine}
              secondaryLatLngs={secondaryLines}
              watchUser
              onLivePosition={pushLiveLocation}
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="table table-sm w-full text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th>#</th>
                  <th>Stop</th>
                  <th>Latitude</th>
                  <th>Longitude</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {resolved.map((r, idx) => (
                  <tr key={r.id}>
                    <td>{idx + 1}</td>
                    <td className="max-w-[140px] truncate">{r.title}</td>
                    <td className="font-mono text-xs">{r.lat != null ? r.lat.toFixed(6) : "—"}</td>
                    <td className="font-mono text-xs">{r.lng != null ? r.lng.toFixed(6) : "—"}</td>
                    <td className="text-xs">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2">
            {resolved.map((s, idx) => (
              <div key={s.id} className="rounded-2xl border border-slate-200 p-3 text-sm">
                <div className="font-bold text-slate-800">
                  Stop {idx + 1}: {s.title}
                </div>
                <div className="text-slate-600">{s.pickupAddress}</div>
                {s.lat != null && s.lng != null ? (
                  <div className="text-xs text-slate-500 mt-1 font-mono">{formatLatLng(s.lat, s.lng)}</div>
                ) : (
                  <div className="text-xs text-amber-600 mt-1">Not geocoded</div>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button type="button" className="btn btn-primary btn-sm" onClick={openRouteInGoogleMaps}>
              Open Google Maps (optimised order)
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={copyAgentPack}>
              Copy route for phone / agent
            </button>
          </div>

          {stops.length === 1 ? (
            <div className="text-xs text-slate-500">
              Only one stop — open Google Maps for single-location navigation.
              {resolved[0]?.lat != null ? (
                <button
                  type="button"
                  className="link link-primary ml-2"
                  onClick={() =>
                    window.open(
                      googleMapsPlaceUrl(resolved[0].lat, resolved[0].lng, resolved[0].title),
                      "_blank"
                    )
                  }
                >
                  Open map
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

/* ===================== Profile ===================== */

function AgentProfile({ user, stats }) {
  const token = user?.token;
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    role: user?.role || "field_agent",
    address: user?.address || "",
    phone: user?.phone || "",
  });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setForm({
          name: data.name || "",
          email: data.email || "",
          role: data.role || "field_agent",
          address: data.address || "",
          phone: data.phone || "",
        });
      } catch {
        /* keep LS */
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const saveAll = async () => {
    if (!token) return alert("Please login again.");
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: String(form.role || "field_agent").trim().replace(/\s+/g, "_"),
        address: form.address.trim(),
        phone: form.phone.trim(),
      };
      const { data } = await axios.put(`${API_BASE_URL}/api/auth/profile`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const stored = JSON.parse(localStorage.getItem("userInfo") || "{}");
      let updated;
      if (stored.user && typeof stored.user === "object") {
        updated = { ...stored, user: { ...stored.user, ...data, token: data.token || token } };
      } else if (stored.userInfo && typeof stored.userInfo === "object") {
        updated = {
          ...stored,
          userInfo: { ...stored.userInfo, ...data, token: data.token || token },
        };
      } else {
        updated = { ...stored, ...data, token: data.token || token };
      }
      localStorage.setItem("userInfo", JSON.stringify(updated));
      setEditing(false);
      alert("Profile updated.");
    } catch {
      alert("Failed to update profile.");
    }
  };

  const cancelEdit = async () => {
    if (token) {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setForm({
          name: data.name || "",
          email: data.email || "",
          role: data.role || "field_agent",
          address: data.address || "",
          phone: data.phone || "",
        });
      } catch {
        /* ignore */
      }
    }
    setEditing(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-800">Profile</h2>
        {!editing ? (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditing(true)}>
            ✏️ Edit
          </button>
        ) : (
          <div className="flex gap-2">
            <button type="button" className="btn btn-sm btn-success" onClick={saveAll}>
              Save
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={cancelEdit}>
              Cancel
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Loading…</div>
      ) : (
        <div className="space-y-3 text-sm text-slate-700">
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-xs uppercase text-slate-500">Name</div>
            {!editing ? (
              <div className="font-semibold">{form.name || "—"}</div>
            ) : (
              <input
                className="input input-bordered input-sm w-full mt-1 text-black"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            )}
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-xs uppercase text-slate-500">Email</div>
            {!editing ? (
              <div className="font-semibold">{form.email || "—"}</div>
            ) : (
              <input
                type="email"
                className="input input-bordered input-sm w-full mt-1 text-black"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
            )}
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-xs uppercase text-slate-500">Role</div>
            <div className="font-semibold">FIELD AGENT</div>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-xs uppercase text-slate-500">Phone</div>
            {!editing ? (
              <div className="font-semibold">{form.phone || "Not added yet"}</div>
            ) : (
              <input
                type="tel"
                className="input input-bordered input-sm w-full mt-1 text-black"
                placeholder="Your mobile (for vendor / seller coordination)"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            )}
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-xs uppercase text-slate-500">Address</div>
            {!editing ? (
              <div className="font-semibold whitespace-pre-wrap">{form.address || "Not added yet"}</div>
            ) : (
              <textarea
                className="textarea textarea-bordered w-full mt-1 text-black min-h-24"
                placeholder="Your address"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              />
            )}
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Total" value={stats.total} />
        <Stat label="Pending" value={stats.pending} />
        <Stat label="Scheduled" value={stats.scheduled} />
        <Stat label="Completed" value={stats.completed} />
      </div>
    </div>
  );
}

/* ===================== UI ===================== */

function Card({ title, children }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
      <h2 className="text-lg font-bold text-slate-800">{title}</h2>
      {children}
    </div>
  );
}

function SideBtn({ active, children, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-xl px-4 py-3 text-sm font-semibold transition ${
        active ? "bg-white/15" : "hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-center">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-lg font-bold text-slate-800">{value}</div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-lg font-bold text-slate-800">{value}</div>
    </div>
  );
}

function Empty({ text }) {
  return <div className="text-slate-400 italic">{text}</div>;
}

function badgeClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "completed") return "badge-success text-white";
  if (s === "scheduled") return "badge-info text-white";
  return "badge-warning";
}

function tabTitle(tab) {
  if (tab === TABS.PICKUPS) return "Assigned Pickups";
  if (tab === TABS.ROUTE) return "Optimised Route";
  return "Profile";
}

function getUserFromLS() {
  try {
    const raw = localStorage.getItem("userInfo");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed.user || parsed;
  } catch {
    return null;
  }
}
