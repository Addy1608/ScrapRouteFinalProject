import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

export default function Profile() {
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
    role: lsUser?.role || "user",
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
          role: data.role || "user",
          address: data.address || "",
        });
      } catch {
        /* keep localStorage fallback */
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const joinedOn = lsUser?.createdAt
    ? new Date(lsUser.createdAt).toLocaleDateString()
    : "Not available";

  const quickActions = [
    { label: "Dashboard", path: "/seller/dashboard", icon: "📊" },
    { label: "Upload E-Waste", path: "/seller/upload", icon: "♻️" },
    { label: "My Listings", path: "/seller/listings", icon: "📦" },
    { label: "Pickup Status", path: "/seller/pickup-status", icon: "🚚" },
  ];

  const saveAll = async () => {
    try {
      if (!token) return alert("Please login again to update profile.");
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: String(form.role || "user").trim().replace(/\s+/g, "_"),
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
      alert("Failed to update profile. Please try again.");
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
          role: data.role || "user",
          address: data.address || "",
        });
      } catch {
        /* ignore */
      }
    }
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body">
          <div className="card-title">My Profile</div>
          <p className="text-sm opacity-70">
            View your account information and use quick actions.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-extrabold text-lg">User Information</h2>
              {!editing ? (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost gap-1"
                  aria-label="Edit profile"
                  onClick={() => setEditing(true)}
                >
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
              <div className="mt-3 text-sm opacity-70">Loading…</div>
            ) : (
              <div className="mt-3 space-y-3">
                <Field
                  label="Full Name"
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
                <div className="rounded-xl border border-base-300 bg-base-200/40 px-3 py-3">
                  <div className="text-xs uppercase tracking-wide opacity-70">Role</div>
                  {!editing ? (
                    <div className="font-semibold break-words mt-1">
                      {String(form.role || "user").replace(/_/g, " ")}
                    </div>
                  ) : (
                    <input
                      type="text"
                      className="input input-bordered w-full mt-2"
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
                  placeholder="Enter your address"
                  onChange={(v) => setForm((p) => ({ ...p, address: v }))}
                />
                <div className="rounded-xl border border-base-300 bg-base-200/40 px-3 py-2">
                  <div className="text-xs uppercase tracking-wide opacity-70">Joined On</div>
                  <div className="font-semibold break-words">{joinedOn}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body">
            <h2 className="font-extrabold text-lg">Quick Actions</h2>
            <p className="text-sm opacity-70">
              Navigate quickly to your most-used pages.
            </p>

            <div className="mt-4 grid gap-3">
              {quickActions.map((action) => (
                <button
                  key={action.path}
                  className="btn btn-outline justify-start"
                  onClick={() => navigate(action.path)}
                >
                  <span className="text-base">{action.icon}</span>
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, editing, onChange, type = "text", multiline, placeholder }) {
  return (
    <div className="rounded-xl border border-base-300 bg-base-200/40 px-3 py-3">
      <div className="text-xs uppercase tracking-wide opacity-70">{label}</div>
      {!editing ? (
        <div className="font-semibold break-words mt-1">{value || "Not added yet"}</div>
      ) : multiline ? (
        <textarea
          className="textarea textarea-bordered w-full mt-2 min-h-24"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={type}
          className="input input-bordered w-full mt-2"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
