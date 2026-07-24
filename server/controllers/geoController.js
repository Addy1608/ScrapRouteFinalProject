const GEO_UA = process.env.NOMINATIM_UA || "ScrapRoute/1.0 (local dev; contact: dev@localhost)";

// @route GET /api/geo/search?q=
const geocodeSearch = async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 3) {
    return res.status(400).json({ message: "Query too short" });
  }
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
    const r = await fetch(url, {
      headers: {
        "User-Agent": GEO_UA,
        Accept: "application/json",
      },
    });
    if (!r.ok) {
      return res.status(502).json({ message: "Geocoding service unavailable" });
    }
    const data = await r.json();
    return res.json(Array.isArray(data) ? data : []);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Geocode failed" });
  }
};

module.exports = { geocodeSearch };
