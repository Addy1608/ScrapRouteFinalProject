import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "../vendor/vendor.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalVendors: 0,
    totalAgents: 0,
    totalItems: 0,
    pendingItems: 0,
    completedItems: 0,
    rejectedItems: 0
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAdminStats();
  }, []);

  const fetchAdminStats = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/api/auth/admin/stats`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch admin stats:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="v-title">
        <h1>Admin Dashboard</h1>
        <p>Complete admin control panel with analytics and system management</p>
      </div>

      {/* Stats Overview */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Users</h3>
            <p className="text-3xl font-bold text-blue-600">{stats.totalUsers}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Vendors</h3>
            <p className="text-3xl font-bold text-green-600">{stats.totalVendors}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Field Agents</h3>
            <p className="text-3xl font-bold text-purple-600">{stats.totalAgents}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Items</h3>
            <p className="text-3xl font-bold text-orange-600">{stats.totalItems}</p>
          </div>
        </div>

        {/* Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Pending Items</h3>
            <p className="text-3xl font-bold text-yellow-600">{stats.pendingItems}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Completed Items</h3>
            <p className="text-3xl font-bold text-green-600">{stats.completedItems}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Rejected Items</h3>
            <p className="text-3xl font-bold text-red-600">{stats.rejectedItems}</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/admin/users" className="v-card block hover:shadow-md transition no-underline text-inherit h-full">
            <div className="font-extrabold text-lg text-gray-900">Manage Users</div>
            <p className="text-sm text-gray-600 mt-1">View and manage all customer accounts</p>
          </Link>
          <Link to="/admin/vendors" className="v-card block hover:shadow-md transition no-underline text-inherit h-full">
            <div className="font-extrabold text-lg text-gray-900">Manage Vendors</div>
            <p className="text-sm text-gray-600 mt-1">View vendors and their field agents</p>
          </Link>
          <Link to="/admin/field-agents" className="v-card block hover:shadow-md transition no-underline text-inherit h-full">
            <div className="font-extrabold text-lg text-gray-900">Field Agents</div>
            <p className="text-sm text-gray-600 mt-1">View all field agents and vendor assignments</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
