import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useContext } from "react";
import AuthContext from "../../context/AuthContext";
import axios from "axios";
import "./vendor.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const Agents = () => {
  const { user } = useContext(AuthContext);
  const [agents, setAgents] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const token = user?.token;
      if (!token) {
        console.error("No authentication token found");
        return;
      }

      const { data } = await axios.get(`${API_BASE_URL}/api/auth/field-agents`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Backend now handles filtering by parentVendorId, so we can use data directly
      setAgents(data);
    } catch (error) {
      console.error("Failed to fetch agents:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  const refresh = () => fetchAgents();

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return agents;

    return agents.filter((a) => {
      const name = (a.name || "").toLowerCase();
      const email = (a.email || "").toLowerCase();
      return name.includes(term) || email.includes(term);
    });
  }, [agents, q]);

  return (
    <div>
      <div className="v-title">
        <h1>Agents</h1>
        <p>Registered field agents available for assignment</p>
      </div>

      <div className="v-card" style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <input
          className="input input-bordered w-full text-black"
          placeholder="Search by name or email..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="v-btn-green" style={{ height: 40 }} onClick={refresh}>
          Refresh
        </button>
        <Link 
          to="/vendor/register-agent" 
          className="btn btn-primary btn-sm"
        >
          Register New Agent
        </Link>
      </div>

      {loading ? (
        <div className="v-card text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <div className="text-gray-500 mt-4">Loading agents...</div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="v-card text-center text-gray-500 font-bold">
          No field agents found.
          <div className="text-xs text-gray-400 mt-2">
            Register a Field Agent account to see it here.
          </div>
        </div>
      ) : (
        filtered.map((a) => (
          <div key={a.email} className="v-card">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div className="v-items-title">{a.name || "Field Agent"}</div>
                <div className="v-meta">
                  <div><b>Email:</b> {a.email}</div>
                  <div><b>Role:</b> {a.role || "field_agent"}</div>
                  <div>
                    <b>Registered At:</b>{" "}
                    {a.createdAt ? new Date(a.createdAt).toLocaleString() : "—"}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center" }}>
                <span className="badge badge-success text-white">Active</span>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default Agents;
