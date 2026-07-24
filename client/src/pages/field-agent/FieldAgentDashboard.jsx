import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import AuthContext from '../../context/AuthContext';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const FieldAgentDashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [assignedPickups, setAssignedPickups] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAssignedPickups = async () => {
    try {
      const token = user?.token;
      if (!token) return;

      const { data } = await axios.get(`${API_BASE_URL}/api/auth/assigned-pickups`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      setAssignedPickups(data);
    } catch (error) {
      console.error("Failed to fetch assigned pickups:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignedPickups();
  }, []);

  const handleStatusUpdate = async (pickupId, newStatus) => {
    try {
      const token = user?.token;
      await axios.put(`${API_BASE_URL}/api/auth/update-pickup-status/${pickupId}`, 
        { status: newStatus },
        { headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      // Refresh the pickups list
      fetchAssignedPickups();
    } catch (error) {
      console.error("Failed to update pickup status:", error);
      alert("Failed to update pickup status");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending': return <span className="badge badge-warning">Pending</span>;
      case 'scheduled': return <span className="badge badge-info">Scheduled</span>;
      case 'completed': return <span className="badge badge-success">Completed</span>;
      default: return <span className="badge badge-ghost">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <div className="text-gray-500 mt-4">Loading your assigned pickups...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Field Agent Dashboard</h1>
              <p className="text-sm text-gray-600">Manage your assigned pickups</p>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                Agent: <span className="font-semibold">{user?.name}</span>
              </span>
              <button 
                onClick={() => {
                  localStorage.removeItem("userInfo");
                  navigate('/login');
                }}
                className="btn btn-sm btn-outline"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assignedPickups.map((pickup) => (
            <div key={pickup._id} className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{pickup.title}</h3>
                  <p className="text-sm text-gray-600">{pickup.category} - {pickup.model}</p>
                </div>
                <div className={getStatusColor(pickup.status)}>
                  {getStatusBadge(pickup.status)}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Customer:</span>
                  <span className="font-medium">{pickup.uploaderName}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Contact:</span>
                  <span className="font-medium">{pickup.contactPhone}</span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Pickup Address:</span>
                  <span className="font-medium text-right">{pickup.pickupAddress}</span>
                </div>

                {pickup.scheduledAt && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Scheduled:</span>
                    <span className="font-medium">
                      {new Date(pickup.scheduledAt).toLocaleString()}
                    </span>
                  </div>
                )}

                {pickup.completedAt && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Completed:</span>
                    <span className="font-medium text-green-600">
                      {new Date(pickup.completedAt).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex gap-2">
                {pickup.status === 'pending' && (
                  <button
                    onClick={() => handleStatusUpdate(pickup._id, 'scheduled')}
                    className="btn btn-primary btn-sm"
                  >
                    Schedule Pickup
                  </button>
                )}
                
                {pickup.status === 'scheduled' && (
                  <button
                    onClick={() => handleStatusUpdate(pickup._id, 'completed')}
                    className="btn btn-success btn-sm"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {assignedPickups.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg font-medium">No assigned pickups</div>
            <p className="text-gray-400 text-sm mt-2">
              You haven't been assigned any pickups yet. Check back later for new assignments.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FieldAgentDashboard;
