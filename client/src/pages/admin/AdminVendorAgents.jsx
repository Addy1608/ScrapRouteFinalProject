import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import "../vendor/vendor.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

function Avatar({ name }) {
  const ch = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-600 to-slate-800 text-white flex items-center justify-center font-extrabold text-lg shrink-0">
      {ch}
    </div>
  );
}

export default function AdminVendorAgents() {
  const { vendorId } = useParams();
  const navigate = useNavigate();
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const token = useMemo(() => {
    try {
      const s = JSON.parse(localStorage.getItem("userInfo") || "{}");
      const u = s.user || s.userInfo || s;
      return u?.token || "";
    } catch {
      return "";
    }
  }, []);

  useEffect(() => {
    if (!token || !vendorId) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const { data } = await axios.get(
          `${API_BASE_URL}/api/admin/vendors/${vendorId}/agents`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setAgents(Array.isArray(data) ? data : []);
      } catch {
        setAgents([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [token, vendorId]);

  return (
    <div>
      <div className="v-title">
        <button type="button" className="btn btn-sm btn-ghost mb-2" onClick={() => navigate("/admin/vendors")}>
          ← Back to vendors
        </button>
        <h1>Field agents for vendor</h1>
        <p>
          Agents linked with <code className="text-xs bg-gray-100 px-1 rounded">{vendorId}</code> (
          MongoDB <span className="font-semibold">parentVendorId</span>)
        </p>
      </div>

      <div className="v-card">
        {loading ? (
          <div className="text-center font-bold text-gray-500">Loading…</div>
        ) : agents.length === 0 ? (
          <div className="text-center font-bold text-gray-500">
            No field agents registered under this vendor yet. Assign{" "}
            <code className="text-xs">parentVendorId</code> on agent users in MongoDB to link them.
          </div>
        ) : (
          <ul className="space-y-3">
            {agents.map((a) => (
              <li
                key={a._id}
                className="flex items-center gap-4 p-3 rounded-xl border border-gray-200 bg-white"
              >
                <Avatar name={a.name} />
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-gray-900 truncate">{a.name || "—"}</div>
                  <div className="text-sm text-gray-600 truncate">{a.email || "—"}</div>
                  {a.address ? (
                    <div className="text-xs text-gray-500 mt-1 line-clamp-2">{a.address}</div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
