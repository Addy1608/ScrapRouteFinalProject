import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../vendor/vendor.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

function Field({ label, value, editing, onChange, type = "text", multiline, placeholder }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-3">
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      {!editing ? (
        <div className="font-semibold break-words mt-1 text-gray-900">{value || "Not added yet"}</div>
      ) : multiline ? (
        <textarea
          className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-black min-h-24"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={type}
          className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-black"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}

export default function AdminProfile() {
  const navigate = useNavigate();

  const lsUser = useMemo(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("userInfo") || "{}");
      return stored.user || stored.userInfo || stored;
    } catch {
      return {};
    }
  }, []);

  const [form, setForm] = useState({
    name: lsUser?.name || "",
    email: lsUser?.email || "",
    role: lsUser?.role || "admin",
    address: lsUser?.address || "",
  });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);

  const token = lsUser?.token;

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
          role: data.role || "admin",
          address: data.address || "",
        });
      } catch {
        /* keep LS */
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const joinedOn = lsUser?.createdAt ? new Date(lsUser.createdAt).toLocaleDateString() : "Not available";

  const saveAll = async () => {
    try {
      if (!token) return alert("Please login again.");
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: String(form.role || "admin").trim().replace(/\s+/g, "_"),
        address: form.address.trim(),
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
          role: data.role || "admin",
          address: data.address || "",
        });
      } catch {
        /* ignore */
      }
    }
    setEditing(false);
  };

  return (
    <div>
      <div className="v-title">
        <h1>Admin profile</h1>
        <p>Your account details (MongoDB)</p>
      </div>

      <div className="v-card max-w-2xl">
        <div className="flex items-start justify-between gap-2 mb-4">
          <h2 className="text-xl font-extrabold text-gray-900">Account</h2>
          {!editing ? (
            <button type="button" className="text-sm font-bold text-emerald-700" onClick={() => setEditing(true)}>
              ✏️ Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button type="button" className="v-btn-green" style={{ height: 36 }} onClick={saveAll}>
                Save
              </button>
              <button type="button" className="v-btn-red" style={{ height: 36 }} onClick={cancelEdit}>
                Cancel
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="text-gray-500">Loading…</div>
        ) : (
          <div className="space-y-3">
            <Field
              label="Full name"
              editing={editing}
              value={form.name}
              onChange={(v) => setForm((p) => ({ ...p, name: v }))}
            />
            <Field
              label="Email"
              editing={editing}
              value={form.email}
              type="email"
              onChange={(v) => setForm((p) => ({ ...p, email: v }))}
            />
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-3">
              <div className="text-xs uppercase tracking-wide text-gray-500">Role</div>
              {!editing ? (
                <div className="font-semibold mt-1">{String(form.role || "admin").replace(/_/g, " ")}</div>
              ) : (
                <input
                  className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-black"
                  value={form.role}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, role: e.target.value.trim().replace(/\s+/g, "_") }))
                  }
                />
              )}
            </div>
            <Field
              label="Address"
              editing={editing}
              value={form.address}
              multiline
              placeholder="Your address"
              onChange={(v) => setForm((p) => ({ ...p, address: v }))}
            />
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
              <div className="text-xs uppercase tracking-wide text-gray-500">Joined on</div>
              <div className="font-semibold text-gray-900">{joinedOn}</div>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="v-btn-green" onClick={() => navigate("/admin/users")}>
            User list
          </button>
          <button type="button" className="v-btn-green" onClick={() => navigate("/admin/vendors")}>
            Vendor list
          </button>
        </div>
      </div>
    </div>
  );
}
