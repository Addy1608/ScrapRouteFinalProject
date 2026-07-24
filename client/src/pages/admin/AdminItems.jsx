import React, { useState, useEffect } from "react";
import axios from "axios";
import "../vendor/vendor.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

function Avatar({ name }) {
  const ch = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center font-extrabold text-lg shrink-0">
      {ch}
    </div>
  );
}

function badgeClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "rejected") return "badge-error";
  if (s === "scheduled") return "badge-info";
  if (s === "completed" || s === "verified") return "badge-success";
  return "badge-warning";
}

export default function AdminItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/items`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch items:', error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(item => {
    if (filter === "all") return true;
    return item.status === filter;
  });

  const updateItemStatus = async (itemId, newStatus) => {
    try {
      await axios.put(`${API_BASE_URL}/api/uploads/${itemId}`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Update local state
      setItems(prev => prev.map(item => 
        item._id === itemId ? { ...item, status: newStatus } : item
      ));
      
      alert(`Item status updated to ${newStatus}`);
    } catch (error) {
      console.error('Failed to update item status:', error);
      alert('Failed to update item status');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="v-title">
        <h1>All Items</h1>
        <p>Manage all uploaded items and their status</p>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Filter */}
        <div className="mb-6">
          <div className="flex gap-2 flex-wrap">
            <button
              className={`btn btn-sm ${filter === "all" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setFilter("all")}
            >
              All ({items.length})
            </button>
            <button
              className={`btn btn-sm ${filter === "pending" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setFilter("pending")}
            >
              Pending ({items.filter(i => i.status === "pending").length})
            </button>
            <button
              className={`btn btn-sm ${filter === "completed" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setFilter("completed")}
            >
              Completed ({items.filter(i => i.status === "completed").length})
            </button>
            <button
              className={`btn btn-sm ${filter === "rejected" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setFilter("rejected")}
            >
              Rejected ({items.filter(i => i.status === "rejected").length})
            </button>
          </div>
        </div>

        {/* Items List */}
        <div className="v-card">
          {loading ? (
            <div className="text-center font-bold text-gray-500">Loading items...</div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center font-bold text-gray-500">
              No items found for "{filter}" filter
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((item) => (
                <div key={item._id} className="border rounded-lg p-4 bg-white">
                  <div className="flex items-start gap-4">
                    <Avatar name={item.uploaderName} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div>
                          <h3 className="font-bold text-gray-900 truncate">{item.title}</h3>
                          <p className="text-sm text-gray-600">{item.category}</p>
                        </div>
                        <span className={`badge ${badgeClass(item.status)}`}>
                          {item.status}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p><strong>Uploader:</strong> {item.uploaderName}</p>
                          <p><strong>Email:</strong> {item.uploaderEmail}</p>
                          <p><strong>Phone:</strong> {item.contactPhone}</p>
                          <p><strong>Condition:</strong> {item.condition}</p>
                          <p><strong>Model:</strong> {item.model}</p>
                        </div>
                        <div>
                          <p><strong>Pickup Address:</strong> {item.pickupAddress}</p>
                          <p><strong>Assigned Agent:</strong> {item.assignedAgentName || "Not Assigned"}</p>
                          <p><strong>Rating:</strong> {item.rating ? `${item.rating}/5` : "Not Rated"}</p>
                          <p><strong>Created:</strong> {new Date(item.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>

                      {item.description && (
                        <div className="mt-2">
                          <p><strong>Description:</strong> {item.description}</p>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-2 mt-4">
                        {item.status === "pending" && (
                          <>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => updateItemStatus(item._id, "completed")}
                            >
                              Accept
                            </button>
                            <button
                              className="btn btn-error btn-sm"
                              onClick={() => updateItemStatus(item._id, "rejected")}
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {item.status === "completed" && (
                          <button
                            className="btn btn-warning btn-sm"
                            onClick={() => updateItemStatus(item._id, "pending")}
                          >
                            Mark Pending
                          </button>
                        )}
                        {item.status === "rejected" && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => updateItemStatus(item._id, "pending")}
                          >
                            Reconsider
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
