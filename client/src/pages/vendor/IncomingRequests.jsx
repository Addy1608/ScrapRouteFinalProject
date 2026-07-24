import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { getUploadImageList } from "../../utils/uploadImages";
import "./vendor.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

export default function IncomingRequests() {
  const [items, setItems] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selectedAgentByItem, setSelectedAgentByItem] = useState({});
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
      alert(error?.response?.data?.message || "Failed to fetch incoming requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, [token]);

  const incoming = useMemo(() => {
    return items.filter((x) => {
      // Check if status is pending
      if (String(x.status || "pending").toLowerCase() !== "pending") return false;
      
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

  const onAssign = async (item) => {
    const itemId = item?._id;
    const agentId = selectedAgentByItem[itemId];
    const agent = agents.find((a) => a._id === agentId);
    if (!itemId || !agent) return alert("Please select a field agent first.");

    try {
      await axios.put(`${API_BASE_URL}/api/uploads/${itemId}`, {
        status: "scheduled",
        assignedAgentId: agent._id,
        assignedAgentName: agent.name || "Field Agent",
        assignedAgentEmail: agent.email || "",
        acceptedByVendorName: vendor?.name || "Vendor",
      });
      await refresh();
      alert("Pickup assigned successfully.");
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to assign pickup");
    }
  };

  const onReject = async (itemId) => {
    try {
      await axios.put(`${API_BASE_URL}/api/uploads/${itemId}`, {
        status: "rejected",
        rejectedByVendorName: vendor?.name || "Vendor",
      });
      await refresh();
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to reject request");
    }
  };

  if (loading) {
    return (
      <div className="v-card text-center text-gray-500 font-bold">
        Loading incoming requests...
      </div>
    );
  }

  return (
    <div>
      <div className="v-title">
        <h1>Incoming Pickup Requests</h1>
        <p>Seller uploaded items waiting for field-agent assignment</p>
      </div>

      {incoming.length === 0 ? (
        <div className="v-card text-center text-gray-500 font-bold">
          No incoming requests
        </div>
      ) : (
        incoming.map((item) => (
          <div className="v-card" key={item._id}>
            <div className="v-card-grid">
              <div>
                <div className="v-items-title">{item.title || item.category || "Pickup"}</div>
                <div className="v-meta">
                  <div>
                    <b>ID:</b> {item._id}
                  </div>
                  <div>
                    <b>Seller:</b> {item.uploaderName || "—"} ({item.uploaderEmail || "—"})
                  </div>
                  <div>
                    <b>Seller phone (pickup):</b>{" "}
                    {item.contactPhone ? (
                      <a href={`tel:${item.contactPhone}`} style={{ fontWeight: 700 }}>
                        {item.contactPhone}
                      </a>
                    ) : (
                      "—"
                    )}
                  </div>
                  <div>
                    <b>Category:</b> {item.category || "—"} | <b>Model:</b> {item.model || "—"}
                  </div>
                  <div>
                    <b>Condition:</b> {item.condition || "—"} | <b>Year:</b> {item.purchaseYear || "—"}
                  </div>
                  <div>
                    <b>Details:</b> {item.description || item.notes || "—"}
                  </div>
                </div>
              </div>

              <div className="v-actions" style={{ minWidth: 220 }}>
                <select
                  className="select select-bordered w-full text-black mb-2"
                  value={selectedAgentByItem[item._id] || ""}
                  onChange={(e) =>
                    setSelectedAgentByItem((prev) => ({
                      ...prev,
                      [item._id]: e.target.value,
                    }))
                  }
                >
                  <option value="">Assign field agent</option>
                  {agents.map((agent) => (
                    <option key={agent._id} value={agent._id}>
                      {agent.name} ({agent.email})
                    </option>
                  ))}
                </select>

                <button className="v-btn-green" onClick={() => onAssign(item)}>
                  Assign Pickup
                </button>
                <button className="v-btn-red" onClick={() => onReject(item._id)}>
                  Reject
                </button>
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 800, marginBottom: 8, color: "#374151" }}>Photos</div>
              {getUploadImageList(item).length === 0 ? (
                <div style={{ color: "#9ca3af", fontWeight: 600 }}>No photos</div>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                    gap: 8,
                  }}
                >
                  {getUploadImageList(item).map((src, idx) => (
                    <img
                      key={`${item._id}-ph-${idx}`}
                      src={src}
                      alt=""
                      style={{
                        width: "100%",
                        height: 120,
                        borderRadius: 12,
                        objectFit: "cover",
                        border: "1px solid #e5e7eb",
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
