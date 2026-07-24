import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

export async function geocodeAddress(query, token) {
  const q = String(query || "").trim();
  if (!q) return null;
  
  try {
    const { data } = await axios.get(`${API_BASE_URL}/api/geo/search`, {
      params: { q },
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      timeout: 10000, // 10 second timeout
    });
    const first = Array.isArray(data) ? data[0] : null;
    if (!first) return null;
    const lat = parseFloat(first.lat);
    const lng = parseFloat(first.lon);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
    return {
      lat,
      lng,
      displayName: first.display_name || q,
    };
  } catch (error) {
    console.error('Geocoding failed:', error);
    // Fallback to direct Nominatim API if backend fails
    try {
      const fallbackUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
      const response = await fetch(fallbackUrl, {
        headers: {
          "User-Agent": "ScrapRoute/1.0 (local dev)",
          Accept: "application/json",
        },
      });
      if (!response.ok) return null;
      const data = await response.json();
      const first = Array.isArray(data) ? data[0] : null;
      if (!first) return null;
      const lat = parseFloat(first.lat);
      const lng = parseFloat(first.lon);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
      return {
        lat,
        lng,
        displayName: first.display_name || q,
      };
    } catch (fallbackError) {
      console.error('Fallback geocoding also failed:', fallbackError);
      return null;
    }
  }
}

export function googleMapsPlaceUrl(lat, lng, label = "") {
  const q = label ? `${label}` : `${lat},${lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function googleMapsDirectionsUrl(from, to) {
  return `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}&travelmode=driving`;
}

export function osmDirectionsUrl(from, to) {
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${from.lat}%2C${from.lng}%3B${to.lat}%2C${to.lng}`;
}

export function formatLatLng(lat, lng) {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(6)}° ${ns}, ${Math.abs(lng).toFixed(6)}° ${ew}`;
}
