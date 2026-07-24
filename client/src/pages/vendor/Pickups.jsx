import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { getUploadImageList } from "../../utils/uploadImages";
import "./vendor.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

function normStatus(s) {
  return String(s || "").trim().toLowerCase();
}
function safe(value, fallback = "—") {
  if (value === undefined || value === null || String(value).trim() === "") return fallback;
  return String(value);
}
function pickupIdFrom(id) {
  const s = String(id || "");
  const tail = s.length >= 5 ? s.slice(-5) : s.padStart(5, "0");
  return `PKP-${tail}`;
}

export default function Pickups() {
  const [items, setItems] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const vendor = useMemo(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("userInfo") || "{}");
      return stored.user || stored.userInfo || stored;
    } catch {
      return {};
    }
  }, []);

  const token = vendor?.token || "";

  const refresh = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [itemsRes, agentsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/uploads`),
        axios.get(`${API_BASE_URL}/api/auth/field-agents`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      setItems(Array.isArray(itemsRes.data) ? itemsRes.data : []);
      setAgents(Array.isArray(agentsRes.data) ? agentsRes.data : []);
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to fetch pickups");
    } finally {
      setLoading(false);
    }
  };

  const fetchAgentsByLocation = async (pickupAddress) => {
    if (!token || !pickupAddress) return;
    
    try {
      // Extract city/state/area from pickup address
      const addressParts = pickupAddress.toLowerCase().split(/[\s,]+/);
      const city = addressParts.find(part => 
        ['lucknow', 'delhi', 'mumbai', 'bangalore', 'hyderabad', 'chennai', 'kolkata', 'pune'].includes(part)
      );
      
      const { data } = await axios.get(`${API_BASE_URL}/api/auth/agents-by-location`, {
        params: city ? { city } : {},
        headers: { Authorization: `Bearer ${token}` }
      });

      setAgents(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch agents by location:", error);
    }
  };

  useEffect(() => {
    refresh();
  }, [token]);

  // Auto-fetch agents when pickups change based on pickup addresses
  useEffect(() => {
    if (items.length > 0) {
      // Get unique pickup addresses and fetch agents for each
      const uniqueAddresses = [...new Set(items.map(item => item.pickupAddress).filter(Boolean))];
      uniqueAddresses.forEach(address => {
        fetchAgentsByLocation(address);
      });
    }
  }, [items, token]);

  const pickups = useMemo(() => {
    const allowed = new Set(["scheduled", "completed", "verified"]);
    return items.filter((x) => {
      // Check if status is allowed
      if (!allowed.has(normStatus(x.status))) return false;
      
      // Check if item has assigned agent
      if (!(x.assignedAgent || x.assignedAgentId || x.assignedAgentName)) return false;
      
      // Filter out test items
      const title = (x.title || "").toLowerCase();
      const description = (x.description || "").toLowerCase();
      const uploaderEmail = (x.uploaderEmail || "").toLowerCase();
      
      // Test item patterns to exclude
      const testPatterns = [
        'test',
        'test item',
        'test laptop',
        'test mobile',
        'sample',
        'demo',
        'example',
        'debug',
        'testing'
      ];
      
      // Test email patterns to exclude
      const testEmailPatterns = [
        'test',
        'example.com',
        'demo',
        'sample',
        'debug'
      ];
      
      // Check if title, description, or email contains test patterns
      const isTestItem = testPatterns.some(pattern => 
        title.includes(pattern) || 
        description.includes(pattern)
      );
      
      const isTestEmail = testEmailPatterns.some(pattern => 
        uploaderEmail.includes(pattern)
      );
      
      // Exclude test items and test emails
      return !isTestItem && !isTestEmail;
    });
  }, [items]);

  const assignAgent = async (pickupId, agentId) => {
    const agent = agents.find((a) => a._id === agentId);
    if (!agent) return;

    try {
      await axios.put(`${API_BASE_URL}/api/uploads/${pickupId}`, {
        assignedAgentId: agent._id,
        assignedAgentEmail: agent.email,
        assignedAgentName: agent.name,
      });
      await refresh();
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to assign field agent");
    }
  };

  return (
    <div>
      <div className="v-title">
        <h1>Pickups</h1>
        <p>Manage scheduled and completed pickups.</p>
      </div>

      {loading ? (
        <div className="v-card" style={{ textAlign: "center", color: "#6b7280", fontWeight: 800 }}>
          Loading pickups...
        </div>
      ) : pickups.length === 0 ? (
        <div className="v-card" style={{ textAlign: "center", color: "#6b7280", fontWeight: 800 }}>
          No pickups found (Scheduled/Completed).
        </div>
      ) : (
        pickups.map((x) => (
          <div key={x._id} className="v-card">
            <div className="v-card-grid">
              <div className="v-card-left">
                <div className="v-items-title">{safe(x.title || x.category, "Pickup")}</div>

                <ul className="v-ul">
                  <li><b>Pickup ID:</b> {pickupIdFrom(x._id)}</li>
                  <li><b>Status:</b> {safe(x.status)}</li>
                  <li><b>Pickup Address:</b> {safe(x.pickupAddress)}</li>
                  <li>
                    <b>Seller phone:</b>{" "}
                    {x.contactPhone ? (
                      <a href={`tel:${x.contactPhone}`} style={{ fontWeight: 800 }}>
                        {x.contactPhone}
                      </a>
                    ) : (
                      safe(x.contactPhone)
                    )}
                  </li>
                  <li><b>Accepted By:</b> {safe(x.acceptedByVendorName)}</li>
                  <li><b>Assigned Agent:</b> {safe(x.assignedAgentName, "Not Assigned")}</li>
                </ul>

                <div className="v-meta">
                  <div><b>Scheduled At:</b> {x.scheduledAt ? new Date(x.scheduledAt).toLocaleString() : "—"}</div>
                  <div><b>Completed At:</b> {x.completedAt ? new Date(x.completedAt).toLocaleString() : "—"}</div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <div style={{ fontWeight: 900, marginBottom: 8, color: "#111827" }}>Photos</div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
                      gap: 8,
                    }}
                  >
                    {getUploadImageList(x).map((src, idx) => (
                      <img
                        key={`${x._id}-pk-${idx}`}
                        src={src}
                        alt=""
                        style={{
                          width: "100%",
                          height: 100,
                          borderRadius: 10,
                          objectFit: "cover",
                          border: "1px solid #e5e7eb",
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="v-actions" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
                <div style={{ fontWeight: 900, color: "#111827", marginBottom: 8 }}>
                  Assign / Reassign Agent
                </div>

                <select
                  className="input input-bordered w-full text-black"
                  value={x.assignedAgentId || ""}
                  onChange={(e) => assignAgent(x._id, e.target.value)}
                  disabled={normStatus(x.status) === "completed"}
                >
                  <option value="">Select agent…</option>
                  {agents.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} ({a.email})
                    </option>
                  ))}
                </select>

                {normStatus(x.status) !== "completed" ? null : null}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
