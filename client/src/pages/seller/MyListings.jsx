import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { getUploadImageList } from "../../utils/uploadImages";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

function badgeClass(status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "rejected") return "badge-error";
  if (normalized === "scheduled") return "badge-info";
  if (normalized === "completed" || normalized === "verified") return "badge-success";
  return "badge-warning";
}

function DetailLine({ label, value }) {
  return (
    <div className="py-1.5 border-b border-base-300 last:border-0">
      <div className="text-xs uppercase tracking-wide opacity-60">{label}</div>
      <div className="font-medium text-sm break-words">{value || "—"}</div>
    </div>
  );
}

export default function MyListings() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const user = useMemo(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("userInfo") || "{}");
      return stored.user || stored.userInfo || stored;
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const email = user?.email || "";
        const url = email
          ? `${API_BASE_URL}/api/uploads?email=${encodeURIComponent(email)}`
          : `${API_BASE_URL}/api/uploads`;
        const { data } = await axios.get(url);
        setItems(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Failed to fetch listings", error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, [user?.email]);

  const onDelete = async (id) => {
    if (!confirm("Delete this item?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/uploads/${id}`);
      setItems((prev) => prev.filter((item) => item._id !== id));
    } catch (error) {
      alert("Failed to delete item");
    }
  };

  return (
    <div className="space-y-6">
      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body">
          <div className="card-title">My Listings</div>
          <p className="text-sm opacity-70">
            Each row shows every photo you uploaded on the left and item details on the right.
          </p>

          {loading ? (
            <div className="mt-3 text-sm opacity-70">Loading listings...</div>
          ) : items.length === 0 ? (
            <div className="mt-3 text-sm opacity-70">
              No listings yet. Upload from “Upload E-Waste”.
            </div>
          ) : (
            <div className="mt-4 space-y-6">
              {items.map((p) => {
                const imgs = getUploadImageList(p);
                return (
                  <div
                    key={p._id}
                    className="rounded-2xl border border-base-300 bg-base-200/30 overflow-hidden"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-stretch gap-0">
                      <div className="lg:w-[42%] shrink-0 p-4 bg-base-100 border-b lg:border-b-0 lg:border-r border-base-300">
                        <div className="text-xs font-bold uppercase opacity-60 mb-2">Photos</div>
                        {imgs.length === 0 ? (
                          <div className="text-sm opacity-50 py-8 text-center">No images</div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-2 gap-2 max-h-[420px] overflow-y-auto">
                            {imgs.map((src, idx) => (
                              <div
                                key={`${p._id}-img-${idx}`}
                                className="aspect-square rounded-xl overflow-hidden border border-base-300 bg-base-200"
                              >
                                <img
                                  src={src}
                                  alt={`${p.title || "item"} ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 p-4 flex flex-col min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                          <h3 className="text-lg font-extrabold">{p.title || "Untitled"}</h3>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`badge ${badgeClass(p.status)}`}>
                              {p.status || "pending"}
                            </span>
                            <button
                              className="btn btn-xs btn-outline"
                              onClick={() => onDelete(p._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 space-y-0 rounded-xl border border-base-300 bg-base-100 px-3">
                          <DetailLine label="Item ID" value={p._id} />
                          <DetailLine label="Category" value={p.category} />
                          <DetailLine label="Model / details" value={p.model} />
                          <DetailLine label="Year purchased" value={p.purchaseYear} />
                          <DetailLine label="Condition" value={p.condition} />
                          <DetailLine label="Pickup address" value={p.pickupAddress} />
                          <DetailLine label="Description" value={p.description} />
                          <DetailLine label="Notes" value={p.notes} />
                          {p.aiSummary || p.aiRiskLevel ? (
                            <>
                              <div className="py-2 text-xs font-bold uppercase opacity-60">
                                AI insight
                              </div>
                              <DetailLine
                                label="Risk"
                                value={
                                  p.aiRiskLevel
                                    ? `${p.aiRiskLevel}${p.aiRiskScore != null ? ` (${p.aiRiskScore}/100)` : ""}`
                                    : ""
                                }
                              />
                              <DetailLine
                                label="Predicted value (INR)"
                                value={
                                  p.aiPredictedPrice != null ? `₹${p.aiPredictedPrice}` : ""
                                }
                              />
                              <DetailLine label="Summary" value={p.aiSummary} />
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
