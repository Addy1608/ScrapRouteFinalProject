import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../vendor/vendor.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

function Avatar({ name }) {
  const ch = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center font-extrabold text-lg shrink-0">
      {ch}
    </div>
  );
}

export default function AdminVendors() {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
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

  const fetchVendors = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/vendors`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVendors(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch vendors:', error);
      setVendors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    fetchVendors();
  }, [token]);

  return (
    <div>
      <div className="v-title">
        <h1>Registered vendors</h1>
        <p>Vendors from MongoDB with their field agents</p>
      </div>

      <div className="v-card">
        {loading ? (
          <div className="text-center font-bold text-gray-500">Loading…</div>
        ) : vendors.length === 0 ? (
          <div className="text-center font-bold text-gray-500">No vendors found</div>
        ) : (
          <ul className="space-y-3">
            {vendors.map((v) => (
              <li key={v._id} className="border rounded-lg p-4 bg-white hover:bg-gray-50 transition">
                <div className="flex items-center gap-4">
                  <Avatar name={v.name} />
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold text-gray-900 truncate">{v.name || "Vendor"}</div>
                    <div className="text-sm text-gray-600 truncate">{v.email || "No email"}</div>
                    {v.phone && (
                      <div className="text-xs text-gray-500">{v.phone}</div>
                    )}
                  </div>
                  <div className="text-sm text-gray-500">
                    {v.agents && v.agents.length > 0 && `${v.agents.length} agents`}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
