import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

function getCounts(items) {
  const total = items.length;
  const statusNorm = (s) => String(s || "").toLowerCase();

  const pending = items.filter((x) => statusNorm(x.status) === "pending").length;
  const scheduled = items.filter((x) => statusNorm(x.status) === "scheduled").length;
  const completed = items.filter((x) => statusNorm(x.status) === "completed" || statusNorm(x.status) === "verified").length;
  const rejected = items.filter((x) => statusNorm(x.status) === "rejected").length;

  return { total, pending, scheduled, completed, rejected };
}

export default function SellerDashboard() {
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
        console.error("Failed to fetch dashboard items", error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, [user?.email]);

  const counts = useMemo(() => getCounts(items), [items]);

  const recent = useMemo(() => {
    return items
      .slice(0, 5)
      .map((x) => ({
        id: x._id,
        title: x.title,
        status: x.status || "pending",
        createdAt: x.createdAt,
      }));
  }, [items]);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <StatCard label="Items Uploaded" value={counts.total} />
        <StatCard label="Pending" value={counts.pending} />
        <StatCard label="Scheduled" value={counts.scheduled} />
        <StatCard label="Completed" value={counts.completed} />
        <StatCard label="Rejected" value={counts.rejected} />
      </div>

      {/* Recent Activity */}
      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body">
          <div className="card-title">Recent Activity</div>

          {loading ? (
            <div className="mt-3 text-sm opacity-70">Loading...</div>
          ) : recent.length === 0 ? (
            <div className="mt-3 text-sm opacity-70">
              No uploads yet. Go to “Upload E-Waste” and add your first item.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {recent.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-2xl border border-base-300 bg-base-200/40 p-3"
                >
                  <div className="space-y-1">
                    <div className="text-sm">
                      <span className="opacity-70">Item ID: </span>
                      <span className="font-extrabold">{r.id}</span>
                    </div>
                    <div className="text-sm">
                      <span className="opacity-70">Title: </span>
                      <span className="font-extrabold">{r.title || "—"}</span>
                    </div>
                    {r.createdAt && (
                      <div className="text-xs opacity-60">
                        Uploaded: {new Date(r.createdAt).toLocaleString()}
                      </div>
                    )}
                  </div>

                  <span className={`badge ${badgeClass(r.status)}`}>{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="card bg-base-100 border border-base-300 shadow-sm">
      <div className="card-body">
        <div className="text-xs opacity-70">{label}</div>
        <div className="text-3xl font-extrabold">{value}</div>
      </div>
    </div>
  );
}

function badgeClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "rejected") return "badge-error";
  if (s === "scheduled") return "badge-info";
  if (s === "completed" || s === "verified") return "badge-success";
  return "badge-warning"; // pending default
}
