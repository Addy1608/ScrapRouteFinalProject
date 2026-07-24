import React, { useState, useEffect, useMemo } from "react";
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

export default function AdminFieldAgents() {
  const [fieldAgents, setFieldAgents] = useState([]);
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

  const fetchFieldAgents = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/field-agents`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFieldAgents(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch field agents:', error);
      setFieldAgents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    fetchFieldAgents();
  }, [token]);

  return (
    <div>
      <div className="v-title">
        <h1>Field Agents</h1>
        <p>All registered field agents with their vendor information</p>
      </div>

      <div className="v-card">
        {loading ? (
          <div className="text-center font-bold text-gray-500">Loading field agents...</div>
        ) : fieldAgents.length === 0 ? (
          <div className="text-center font-bold text-gray-500">No field agents found</div>
        ) : (
          <div className="space-y-4">
            {fieldAgents.map((agent) => (
              <div key={agent._id} className="border rounded-lg p-4 bg-white hover:bg-gray-50 transition">
                <div className="flex items-start gap-4">
                  <Avatar name={agent.name} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="font-bold text-gray-900">{agent.name || "Field Agent"}</h3>
                        <p className="text-sm text-gray-600">{agent.email || "No email"}</p>
                      </div>
                      <div className="text-sm text-gray-500">
                        Registered: {agent.createdAt ? new Date(agent.createdAt).toLocaleDateString() : "Unknown"}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p><strong>Phone:</strong> {agent.phone || "Not provided"}</p>
                        <p><strong>Address:</strong> {agent.address || "Not provided"}</p>
                      </div>
                      <div>
                        <p><strong>Vendor:</strong> {agent.vendor ? agent.vendor.name : "Not assigned"}</p>
                        {agent.vendor && (
                          <>
                            <p><strong>Vendor Email:</strong> {agent.vendor.email}</p>
                            <p><strong>Vendor Phone:</strong> {agent.vendor.phone || "Not provided"}</p>
                          </>
                        )}
                      </div>
                    </div>

                    {!agent.vendor && (
                      <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                        <p className="text-sm text-yellow-800">
                          <strong>Unassigned:</strong> This field agent is not assigned to any vendor
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
