import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import axios from "axios";
import RoutingMap from "../../components/RoutingMap";
import { astarGridPath, haversineKm, buildOptimizedPolyline, buildStraightPolyline, nearestNeighborOrder } from "../../utils/astarRoute";
import {
  geocodeAddress,
  googleMapsPlaceUrl,
  googleMapsDirectionsUrl,
  osmDirectionsUrl,
  formatLatLng,
} from "../../utils/geoApi";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";
const ASSUMED_SPEED_KMH = 22;

function badgeClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "rejected") return "badge-error";
  if (s === "scheduled") return "badge-info";
  if (s === "completed" || s === "verified") return "badge-success";
  return "badge-warning";
}

function formatAgo(iso) {
  if (!iso) return "—";
  const sec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 0) return "just now";
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  return `${Math.floor(sec / 3600)}h ago`;
}

function isCurrentStage(currentStatus, stageStatus) {
  const current = String(currentStatus || "").toLowerCase();
  const stage = String(stageStatus || "").toLowerCase();
  return current === stage;
}

function isCompletedStage(currentStatus, stageStatus) {
  const current = String(currentStatus || "").toLowerCase();
  const stage = String(stageStatus || "").toLowerCase();
  
  if (current === "rejected") return stage === "rejected";
  if (current === "completed") return stage !== "rejected";
  if (current === "scheduled") return stage === "pending";
  if (current === "pending") return false;
  return false;
}

function getStatusProgressWidth(status) {
  const s = String(status || "").toLowerCase();
  if (s === "rejected") return "25%";
  if (s === "completed") return "100%";
  if (s === "scheduled") return "50%";
  if (s === "pending") return "0%";
  return "0%";
}

export default function PickupStatus() {
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [geoLoading, setGeoLoading] = useState(false);
  const [pickupPt, setPickupPt] = useState(null);
  const [primaryLine, setPrimaryLine] = useState([]);
  const [secondaryLine, setSecondaryLine] = useState([]);
  const [geoErr, setGeoErr] = useState("");
  const [tracking, setTracking] = useState(null);
  const [lastStatus, setLastStatus] = useState(null);
  const [statusChangeAnimation, setStatusChangeAnimation] = useState(false);
  
  // Optimized route state
  const [routeResolved, setRouteResolved] = useState([]);
  const [routePrimaryLine, setRoutePrimaryLine] = useState([]);
  const [routeSecondaryLines, setRouteSecondaryLines] = useState([]);
  const [routeLoading, setRouteLoading] = useState(false);
  const [agentStartPoint, setAgentStartPoint] = useState(null);
  const lastLivePostRef = useRef(0);

  const user = useMemo(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("userInfo") || "{}");
      return stored.user || stored.userInfo || stored;
    } catch {
      return {};
    }
  }, []);

  const token = user?.token;

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const email = user?.email || "";
        const url = email
          ? `${API_BASE_URL}/api/uploads?email=${encodeURIComponent(email)}`
          : `${API_BASE_URL}/api/uploads`;
        const { data } = await axios.get(url);
        const list = Array.isArray(data) ? data : [];
        setItems(list);
        if (list.length > 0) setSelectedId(list[0]._id);
      } catch (error) {
        console.error("Failed to fetch pickup items", error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, [user?.email]);

  const selected = useMemo(
    () => items.find((x) => x._id === selectedId) || null,
    [items, selectedId]
  );

  useEffect(() => {
    if (!selected || !token) {
      setPickupPt(null);
      setPrimaryLine([]);
      setSecondaryLine([]);
      setGeoErr("");
      return;
    }

    let cancelled = false;
    const addr = (selected.pickupAddress || "").trim();
    if (!addr) {
      setPickupPt(null);
      setGeoErr("No pickup address on this listing.");
      return;
    }

    (async () => {
      setGeoLoading(true);
      setGeoErr("");
      try {
        const geo = await geocodeAddress(addr, token);
        if (cancelled) return;
        if (!geo) {
          setPickupPt(null);
          setGeoErr("Could not locate address (try updating pickup address on upload).");
          return;
        }
        setPickupPt(geo);
      } catch (e) {
        if (!cancelled) setGeoErr(e?.response?.data?.message || "Geocoding failed.");
      } finally {
        if (!cancelled) setGeoLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selected, token]);

  useEffect(() => {
    if (!selected?._id || !token) {
      setTracking(null);
      return;
    }
    let cancelled = false;

    const pull = async () => {
      try {
        // Get tracking data
        const { data: trackingData } = await axios.get(`${API_BASE_URL}/api/uploads/${selected._id}/tracking`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        
        // Get updated pickup status
        const { data: pickupData } = await axios.get(`${API_BASE_URL}/api/uploads/${selected._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        
        if (!cancelled) {
          setTracking(trackingData);
          
          // Check for status change
          const currentStatus = pickupData.status;
          if (lastStatus && lastStatus !== currentStatus) {
            setStatusChangeAnimation(true);
            setTimeout(() => setStatusChangeAnimation(false), 1000);
          }
          setLastStatus(currentStatus);
          
          // Update items list if status changed
          setItems(prev => prev.map(item => 
            item._id === selected._id 
              ? { ...item, status: pickupData.status, scheduledAt: pickupData.scheduledAt, completedAt: pickupData.completedAt }
              : item
          ));
          
          // Update selected item if it's the current one
          if (selected._id === pickupData._id) {
            setSelected(prev => ({ 
              ...prev, 
              status: pickupData.status, 
              scheduledAt: pickupData.scheduledAt, 
              completedAt: pickupData.completedAt 
            }));
          }
        }
      } catch {
        if (!cancelled) setTracking(null);
      }
    };

    pull();
    const id = setInterval(pull, 3000); // Update every 3 seconds for real-time feel
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [selected?._id, token]);

  const agentPt = useMemo(() => {
    if (!tracking?.assigned || tracking?.lastLat == null || tracking?.lastLng == null) return null;
    return { lat: tracking.lastLat, lng: tracking.lastLng };
  }, [tracking]);

  useEffect(() => {
    if (!pickupPt) {
      setPrimaryLine([]);
      setSecondaryLine([]);
      return;
    }
    if (!agentPt) {
      setPrimaryLine([]);
      setSecondaryLine([]);
      return;
    }
    const straight = [{ lat: agentPt.lat, lng: agentPt.lng }, { lat: pickupPt.lat, lng: pickupPt.lng }];
    const optimized = astarGridPath(agentPt, pickupPt);
    setPrimaryLine(optimized);
    setSecondaryLine([straight]);
  }, [pickupPt, agentPt]);

  const distanceEta = useMemo(() => {
    if (!pickupPt || !agentPt) return null;
    const km = haversineKm(agentPt, pickupPt);
    const hours = km / ASSUMED_SPEED_KMH;
    const minutes = Math.max(1, Math.round(hours * 60));
    return { km: km.toFixed(2), minutes };
  }, [pickupPt, agentPt]);

  // Build actual route from database - Always show path when agent assigned
  useEffect(() => {
    if (!selected || !token) {
      setRouteResolved([]);
      setRoutePrimaryLine([]);
      setRouteSecondaryLines([]);
      setAgentStartPoint(null);
      return;
    }

    let cancelled = false;

    const buildActualRoute = async () => {
      setRouteLoading(true);
      setGeoErr("");
      
      try {
        // Get field agent's address from database
        let agentLocation = null;
        
        if (tracking?.agentAddress) {
          // Get agent's registered address from database
          const agentGeo = await geocodeAddress(tracking.agentAddress, token);
          if (agentGeo && !cancelled) {
            agentLocation = {
              id: 'agent-start',
              title: 'Field Agent Address',
              pickupAddress: tracking.agentAddress,
              lat: agentGeo.lat,
              lng: agentGeo.lng,
              displayName: `Agent: ${tracking.agentName || 'Field Agent'}`,
              pt: { lat: agentGeo.lat, lng: agentGeo.lng },
              isStartPoint: true
            };
          }
        }
        
        // Use live GPS if available, but always show agent address as start
        if (tracking?.lastLat != null && tracking?.lastLng != null && agentLocation) {
          // Update agent location with live GPS but keep address info
          agentLocation = {
            ...agentLocation,
            lat: tracking.lastLat,
            lng: tracking.lastLng,
            pt: { lat: tracking.lastLat, lng: tracking.lastLng },
            isLive: true,
            lastUpdate: tracking.lastLocationAt
          };
        }

        // Get user's pickup address from database
        if (!pickupPt) {
          if (!cancelled) {
            setRouteResolved([]);
            setRoutePrimaryLine([]);
            setRouteSecondaryLines([]);
          }
          return;
        }

        const pickupLocation = {
          id: selected._id,
          title: selected.title || 'User Pickup',
          pickupAddress: selected.pickupAddress || '',
          lat: pickupPt.lat,
          lng: pickupPt.lng,
          displayName: selected.pickupAddress || 'User Pickup Location',
          pt: { lat: pickupPt.lat, lng: pickupPt.lng },
          isDestination: true
        };

        // Build route: Agent Address -> User Pickup
        let routePoints = [];
        
        if (agentLocation) {
          routePoints = [
            agentLocation,  // START: Field Agent Address
            pickupLocation  // END: User Pickup Address
          ];
          setAgentStartPoint(agentLocation);
        } else {
          routePoints = [pickupLocation];
        }

        // ALWAYS build route when we have agent and pickup points
        if (routePoints.length >= 2) {
          const pts = routePoints.map((w) => w.pt);
          
          // Always build both routes for visualization
          const directRoute = buildStraightPolyline(pts);
          
          // Build optimized route
          let optimizedRoute = [];
          try {
            const orderIdx = nearestNeighborOrder(pts);
            const orderedPts = orderIdx.map((i) => pts[i]);
            optimizedRoute = buildOptimizedPolyline(orderedPts);
          } catch (e) {
            // Fallback to direct route if optimization fails
            optimizedRoute = directRoute;
          }
          
          if (!cancelled) {
            // Ensure we have valid route data
            const primaryRoute = optimizedRoute.length > 0 ? optimizedRoute : directRoute;
            const secondaryRoute = directRoute.length > 0 ? directRoute : [];
            
            setRoutePrimaryLine(primaryRoute);  // Primary: Optimized route (green)
            setRouteSecondaryLines([secondaryRoute]); // Secondary: Direct route (gray)
            setRouteResolved(routePoints);
            
            console.log('Route built successfully:', {
              routePoints: routePoints.length,
              primaryRoute: primaryRoute.length,
              secondaryRoute: secondaryRoute.length,
              hasAgent: !!agentLocation,
              hasPickup: !!pickupLocation
            });
          }
        } else {
          // Fallback: Show at least the pickup location
          if (!cancelled) {
            setRoutePrimaryLine([]);
            setRouteSecondaryLines([]);
            setRouteResolved(routePoints);
          }
        }

      } catch (e) {
        if (!cancelled) {
          setGeoErr(e?.response?.data?.message || e?.message || "Route building failed");
        }
      } finally {
        if (!cancelled) {
          setRouteLoading(false);
        }
      }
    };

    buildActualRoute();
    
    return () => {
      cancelled = true;
    };
  }, [selected, token, tracking, pickupPt]);

  const markers = useMemo(() => {
    const m = [];
    
    // Add route markers to match legend exactly
    if (routeResolved.length > 0) {
      routeResolved.forEach((point, idx) => {
        if (point.lat != null && point.lng != null) {
          let markerKind = "pickup";
          let markerLabel = `${point.title}<br/>${formatLatLng(point.lat, point.lng)}`;
          
          // DELIVERY AGENT (Green Dot) - Always show agent as green dot
          if (point.isStartPoint || point.id === 'agent-start' || point.id === 'agent-live') {
            markerKind = "live-agent";  // Green dot for delivery agent
            const agentName = tracking?.agentName || 'Delivery Agent';
            const liveStatus = point.isLive ? '(Live)' : '';
            markerLabel = `${agentName} ${liveStatus}<br/>Delivery Agent<br/>${formatLatLng(point.lat, point.lng)}`;
          }
          // YOUR PICKUP LOCATION (Blue Dot) - Always show pickup as blue dot
          else if (point.isDestination || point.id === selected._id) {
            markerKind = "destination";  // Blue dot for pickup location
            markerLabel = `Your Pickup Location<br/>${point.pickupAddress}<br/>${formatLatLng(point.lat, point.lng)}`;
          }
          
          m.push({
            lat: point.lat,
            lng: point.lng,
            kind: markerKind,
            label: markerLabel,
            isStartPoint: point.isStartPoint || false,
            isDestination: point.isDestination || false,
            isLive: point.isLive || false
          });
        }
      });
    }
    
    return m;
  }, [routeResolved, selected, tracking]);

  const copyShareBundle = async () => {
    if (!pickupPt || !selected) return;
    const gUrl = googleMapsPlaceUrl(pickupPt.lat, pickupPt.lng, selected.title || "Pickup");
    let body = `ScrapRoute — ${selected.title || "Pickup"}\n`;
    body += `Pickup: ${formatLatLng(pickupPt.lat, pickupPt.lng)}\n`;
    body += `Google Maps: ${gUrl}\n`;
    if (agentPt && tracking?.agentName) {
      body += `Agent: ${tracking.agentName}\n`;
      if (tracking.agentPhone) body += `Agent phone: ${tracking.agentPhone}\n`;
    }
    if (selected.contactPhone) body += `Your contact on file: ${selected.contactPhone}\n`;
    try {
      await navigator.clipboard.writeText(body);
      alert("Copied — share with your agent if needed.");
    } catch {
      alert(body);
    }
  };

  const openGoogleDir = () => {
    if (!pickupPt) return;
    
    // Always show destination point (pickup) as the main area
    // and insert start point (agent) as the origin
    let agentLocation = null;
    
    if (tracking?.lastLat != null && tracking?.lastLng != null) {
      // Use live GPS location as start point
      agentLocation = { lat: tracking.lastLat, lng: tracking.lastLng };
    } else if (tracking?.agentAddress) {
      // Use agent's registered address as start point
      agentLocation = agentPt;
    }
    
    if (agentLocation) {
      // Show Google Maps with directions instantly (no title in query)
      const destinationQuery = encodeURIComponent(selected?.pickupAddress || `${pickupPt.lat},${pickupPt.lng}`);
      const startQuery = encodeURIComponent(`${agentLocation.lat},${agentLocation.lng}`);
      
      // Google Maps directions URL - shows directions instantly, no title
      const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${startQuery}&destination=${destinationQuery}`;
      
      window.open(googleMapsUrl, "_blank");
    } else {
      // Fallback to just pickup location as destination
      window.open(googleMapsPlaceUrl(pickupPt.lat, pickupPt.lng, selected?.title || ""), "_blank");
    }
  };

  const openOsmDir = () => {
    if (!pickupPt) return;
    
    // Always show destination point (pickup) as the main area
    // and insert start point (agent) as the origin
    let agentLocation = null;
    
    if (tracking?.lastLat != null && tracking?.lastLng != null) {
      // Use live GPS location as start point
      agentLocation = { lat: tracking.lastLat, lng: tracking.lastLng };
    } else if (tracking?.agentAddress) {
      // Use agent's registered address as start point
      agentLocation = agentPt;
    }
    
    if (agentLocation) {
      // Show OSM with directions instantly (no title in query)
      const osmUrl = `https://www.openstreetmap.org/directions?from=${agentLocation.lat},${agentLocation.lng}&to=${pickupPt.lat},${pickupPt.lng}`;
      
      window.open(osmUrl, "_blank");
    } else {
      // Fallback to just pickup location as destination
      window.open(
        `https://www.openstreetmap.org/?mlat=${pickupPt.lat}&mlon=${pickupPt.lng}#map=16/${pickupPt.lat}/${pickupPt.lng}`,
        "_blank"
      );
    }
  };

  const handleRatingSubmit = async (pickupId, rating) => {
    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/api/uploads/${pickupId}/rate`,
        { rating },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Update the selected item with the new rating
      setSelected(prev => ({
        ...prev,
        rating: data.rating,
        ratingComment: data.message
      }));
      
      // Also update the items list
      setItems(prev => prev.map(item => 
        item._id === pickupId 
          ? { ...item, rating: data.rating, ratingComment: data.message }
          : item
      ));
      
      alert('Thank you for your rating!');
    } catch (error) {
      console.error('Failed to submit rating:', error);
      alert('Failed to submit rating. Please try again.');
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body">
          <div className="card-title">Pickup Requests</div>

          {loading ? (
            <div className="mt-3 text-sm opacity-70">Loading...</div>
          ) : items.length === 0 ? (
            <div className="mt-3 text-sm opacity-70">No pickup requests yet.</div>
          ) : (
            <div className="mt-4 space-y-3">
              {items.map((p) => (
                <button
                  key={p._id}
                  type="button"
                  className={`w-full text-left rounded-2xl border border-base-300 p-3 transition ${
                    selectedId === p._id ? "bg-emerald-50" : "bg-base-200/40 hover:bg-base-200"
                  }`}
                  onClick={() => setSelectedId(p._id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold">{p.title}</div>
                    <span className={`badge ${badgeClass(p.status)}`}>{p.status || "pending"}</span>
                  </div>
                  <div className="text-xs opacity-70 mt-1">Pickup ID: {p._id}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body">
          <div className="card-title">Track your pickup</div>
          <p className="text-xs opacity-70 mt-1">
            <b>Live tracking</b> - See your delivery agent&apos;s real-time location and movement, just like food delivery apps.
          </p>

          {/* Progress Indicator */}
          {selected && (
            <div className={`mt-4 ${statusChangeAnimation ? 'animate-pulse' : ''}`}>
              <div className="flex items-center justify-between relative">
                {statusChangeAnimation && (
                  <div className="absolute inset-0 flex items-center justify-center z-20">
                    <div className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold animate-bounce">
                      Status Updated!
                    </div>
                  </div>
                )}
                {/* Progress Line */}
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 h-0.5 bg-gray-300 w-full"></div>
                <div 
                  className="absolute left-0 top-1/2 transform -translate-y-1/2 h-0.5 bg-blue-500 transition-all duration-500"
                  style={{
                    width: getStatusProgressWidth(selected.status)
                  }}
                ></div>
                
                {/* Progress Stages */}
                {[
                  { status: 'pending', label: 'Pending' },
                  { status: 'scheduled', label: 'Scheduled' },
                  { status: 'completed', label: 'Completed' },
                  { status: 'rejected', label: 'Rejected' }
                ].map((stage, index) => (
                  <div key={stage.status} className="relative flex flex-col items-center z-10">
                    <div
                      className={`w-4 h-4 rounded-full border-2 transition-all duration-300 ${
                        isCurrentStage(selected.status, stage.status)
                          ? 'bg-blue-500 border-blue-500 scale-125'
                          : isCompletedStage(selected.status, stage.status)
                          ? 'bg-blue-500 border-blue-500'
                          : 'bg-white border-gray-300'
                      }`}
                    ></div>
                    <div className="text-xs mt-1 text-center whitespace-nowrap">
                      <span className={`${
                        isCurrentStage(selected.status, stage.status)
                          ? 'font-bold text-blue-600'
                          : isCompletedStage(selected.status, stage.status)
                          ? 'text-gray-700'
                          : 'text-gray-400'
                      }`}>
                        {stage.label}
                      </span>
                      {stage.status === 'pending' && selected.createdAt && (
                        <div className="text-xs opacity-60">
                          {formatAgo(selected.createdAt)}
                        </div>
                      )}
                      {stage.status === 'scheduled' && selected.scheduledAt && (
                        <div className="text-xs opacity-60">
                          {formatAgo(selected.scheduledAt)}
                        </div>
                      )}
                      {stage.status === 'completed' && selected.completedAt && (
                        <div className="text-xs opacity-60">
                          {formatAgo(selected.completedAt)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!selected ? (
            <div className="mt-3 text-sm opacity-70">Select a pickup to see the map.</div>
          ) : (
            <>
              {tracking?.assigned && (
                <div className="mt-3 rounded-xl border border-base-300 bg-base-200/50 p-4 text-sm space-y-3">
                  {/* Swiggy-style Agent Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center text-white font-bold">
                        {tracking?.agentName ? tracking.agentName.charAt(0).toUpperCase() : 'A'}
                      </div>
                      <div>
                        <div className="font-bold text-gray-800">{tracking?.agentName || 'Delivery Agent'}</div>
                        <div className="text-xs text-gray-600">Field Agent</div>
                      </div>
                    </div>
                    {tracking?.lastLat != null && tracking?.lastLng != null && (
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-xs font-semibold text-green-600">LIVE</span>
                      </div>
                    )}
                  </div>

                  {/* Swiggy-style Status */}
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                          <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                        </svg>
                      </div>
                      <div className="font-semibold text-green-800">Your pickup is on the way!</div>
                    </div>
                    {distanceEta ? (
                      <div className="text-green-700">
                        <span className="font-bold">{distanceEta.minutes}</span> mins · 
                        <span className="font-bold"> {distanceEta.km}</span> km away
                      </div>
                    ) : (
                      <div className="text-green-700">Preparing route for delivery...</div>
                    )}
                  </div>

                  {/* Agent Actions */}
                  <div className="flex gap-2">
                    {tracking?.agentPhone && (
                      <a href={`tel:${tracking.agentPhone}`} className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-3 rounded-lg text-center font-semibold transition-colors">
                        <svg className="w-4 h-4 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"/>
                        </svg>
                        Call
                      </a>
                    )}
                    <button className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-3 rounded-lg font-semibold transition-colors">
                      <svg className="w-4 h-4 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd"/>
                      </svg>
                      Track
                    </button>
                  </div>

                  {/* Last Update */}
                  {tracking?.lastLocationAt && (
                    <div className="text-xs text-gray-500 text-center">
                      Last updated: {formatAgo(tracking.lastLocationAt)}
                    </div>
                  )}
                </div>
              )}

              {!tracking?.assigned && ["scheduled", "pending", "verified"].includes(String(selected.status).toLowerCase()) ? (
                <div className="mt-2 text-xs opacity-70">
                  No field agent assigned yet.
                </div>
              ) : null}

              {!selected ? (
                <div className="mt-3 text-sm opacity-70">Select a pickup to see the map.</div>
              ) : routeLoading ? (
                <div className="mt-3 text-sm opacity-70">Building optimized route...</div>
              ) : geoErr ? (
                <div className="mt-3 text-sm text-error">{geoErr}</div>
              ) : (
                <>
                  <div className="mt-3">
                    <RoutingMap
                      height={260}
                      markers={markers}
                      primaryLatLngs={routePrimaryLine}
                      secondaryLatLngs={routeSecondaryLines}
                      watchUser={false}
                    />
                    {/* Debug info for route data */}
                    {process.env.NODE_ENV === 'development' && (
                      <div className="text-xs opacity-60 mt-2">
                        Route points: {routeResolved.length} | 
                        Primary route: {routePrimaryLine.length} points | 
                        Secondary routes: {routeSecondaryLines.length} lines
                      </div>
                    )}
                  </div>

                  <div className="mt-3 rounded-xl border border-base-300 bg-base-200/40 p-3 text-sm space-y-1">
                    <div className="font-bold text-xs uppercase opacity-60">Live Tracking</div>
                    <div className="text-xs opacity-70">
                      <span className="font-semibold text-green-600">Green Dot</span> = {tracking?.agentName || 'Delivery Agent'} (Live) ·{" "}
                      <span className="font-semibold text-blue-600">Blue Dot</span> = Your Pickup Location
                    </div>
                    <div className="text-xs opacity-70 mt-1">
                      <span className="font-semibold text-emerald-700">Green Line</span> = Route to Your Pickup ·{" "}
                      <span className="font-semibold text-gray-500">Gray Line</span> = Direct Route
                    </div>
                    <div className="text-xs opacity-70 mt-1">
                      <span className="font-semibold text-purple-600">TRACKING</span> = Agent Location <span className="text-gray-400">{'->'}</span> Your Pickup
                    </div>
                    {agentStartPoint?.isLive && (
                      <div className="text-xs opacity-70 mt-1">
                        <span className="font-semibold text-green-600">LIVE</span> = Real-time location updates every 3 seconds
                      </div>
                    )}
                    {routeResolved.length > 1 && distanceEta && (
                      <div className="text-xs opacity-70 mt-1">
                        Distance: {distanceEta.km} km · ETA: ~{distanceEta.minutes} min
                      </div>
                    )}
                    {tracking?.lastLocationAt && (
                      <div className="text-xs opacity-60 mt-1">
                        Last updated: {formatAgo(tracking.lastLocationAt)}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                    <button type="button" className="btn btn-primary btn-sm" onClick={openGoogleDir}>
                      Open Google Maps
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={openOsmDir}>
                      Open OSM directions
                    </button>
                  </div>

                  <button type="button" className="btn btn-secondary btn-sm w-full mt-2" onClick={copyShareBundle}>
                    Copy details
                  </button>
                </>
              )}

              <div className="mt-4 space-y-2 border-t border-base-300 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-extrabold">{selected.title}</div>
                  <span className={`badge ${badgeClass(selected.status)}`}>{selected.status}</span>
                </div>
                <ul>
                  <li><b>Assigned Agent:</b> {selected.assignedAgentName || "Not Assigned"}</li>
                  {selected.assignedAgentEmail && (
                    <li><b>Agent Email:</b> {selected.assignedAgentEmail}</li>
                  )}
                  {selected.assignedAgentPhone && (
                    <li><b>Agent Phone:</b> {selected.assignedAgentPhone}</li>
                  )}
                  <li><b>Status:</b> {selected.status}</li>
                </ul>
                
                {/* Rating Section - Show only when pickup is completed */}
                {String(selected.status).toLowerCase() === 'completed' && (
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-blue-900 mb-2">Rate this pickup service</h4>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-sm text-gray-700">Your Rating:</span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className={`w-6 h-6 rounded transition-colors ${
                              star <= (selected.rating || 0)
                                ? 'text-yellow-400 hover:text-yellow-500'
                                : 'text-gray-300 hover:text-yellow-400'
                            }`}
                            onClick={() => handleRatingSubmit(selected._id, star)}
                            title={`Rate ${star} star${star !== 1 ? 's' : ''}`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                      {selected.rating && (
                        <span className="text-sm text-gray-600 ml-2">
                          ({selected.rating}/5)
                        </span>
                      )}
                    </div>
                    {selected.ratingComment && (
                      <div className="text-sm text-gray-700 italic">
                        "{selected.ratingComment}"
                      </div>
                    )}
                  </div>
                )}
                
                <div className="text-sm opacity-70">Pickup ID: {selected._id}</div>
                {selected.pickupAddress ? (
                  <div className="text-sm">
                    <span className="opacity-70">Address: </span>
                    {selected.pickupAddress}
                  </div>
                ) : null}
                {selected.contactPhone ? (
                  <div className="text-sm">
                    <span className="opacity-70">Contact: </span>
                    <a className="link link-primary" href={`tel:${selected.contactPhone}`}>
                      {selected.contactPhone}
                    </a>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
