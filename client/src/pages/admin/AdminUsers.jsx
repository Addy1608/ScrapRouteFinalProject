import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "../vendor/vendor.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

function Avatar({ name }) {
  const ch = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <div
      className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center font-extrabold text-lg shrink-0"
      aria-hidden
    >
      {ch}
    </div>
  );
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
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
    if (!token) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/admin/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUsers(Array.isArray(data) ? data : []);
      } catch {
        setUsers([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  return (
    <div>
      <div className="v-title">
        <h1>Registered users</h1>
        <p>End users (customers) from MongoDB</p>
      </div>

      <div className="v-card">
        {loading ? (
          <div className="text-center font-bold text-gray-500">Loading…</div>
        ) : users.length === 0 ? (
          <div className="text-center font-bold text-gray-500">No users found</div>
        ) : (
          <ul className="space-y-3">
            {users.map((u) => (
              <li
                key={u._id}
                className="flex items-center gap-4 p-3 rounded-xl border border-gray-200 bg-white"
              >
                <Avatar name={u.name} />
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-gray-900 truncate">{u.name || "—"}</div>
                  <div className="text-sm text-gray-600 truncate">{u.email || "—"}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    Role: {String(u.role || "").replace(/_/g, " ")}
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
