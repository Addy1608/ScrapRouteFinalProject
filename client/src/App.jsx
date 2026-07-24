// client/src/App.jsx



import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

import ProtectedRoute from "./components/ProtectedRoute";
import RoleProtectedRoute from "./components/RoleProtectedRoute";

// Public
import RoleSelection from "./pages/roleselection";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Unauthorized from "./pages/Unauthorized";
import OtpVerification from "./pages/OtpVerification";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// Seller/User module
import SellerLayout from "./pages/seller/SellerLayout";
import SellerDashboardNew from "./pages/seller/SellerDashboardNew";
import UploadPage from "./pages/UploadPage";
import MyListings from "./pages/seller/MyListings";
import PickupStatus from "./pages/seller/PickupStatus";
import Profile from "./pages/seller/Profile";

// Vendor module
import VendorLayout from "./pages/vendor/VendorLayout";
import IncomingRequests from "./pages/vendor/IncomingRequests";
import Pickups from "./pages/vendor/Pickups";
import Agents from "./pages/vendor/Agents";
import RegisterAgent from "./pages/vendor/RegisterAgent";
import AgentAnalytics from "./pages/vendor/AgentAnalytics";
import VendorProfile from "./pages/vendor/Profile";

// Field Agent module (Option B)
import FieldAgentDashboard from "./pages/fieldagent/FADashboard";
import FieldAgentDashboardNew from "./pages/field-agent/FieldAgentDashboard";

// Admin module (NEW)
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminVendors from "./pages/admin/AdminVendors";
import AdminVendorAgents from "./pages/admin/AdminVendorAgents";
import AdminProfile from "./pages/admin/AdminProfile";

function App() {
  return (
    <Router>
      <Routes>
        {/* Public */}
        <Route path="/" element={<RoleSelection />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/otp-verification" element={<OtpVerification />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* ✅ Admin ONLY */}
        <Route
          path="/admin"
          element={
            <RoleProtectedRoute allowedRoles={["ADMIN"]}>
              <AdminLayout />
            </RoleProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="vendors" element={<AdminVendors />} />
          <Route path="vendors/:vendorId/agents" element={<AdminVendorAgents />} />
          <Route path="profile" element={<AdminProfile />} />
        </Route>

        {/* ✅ Field Agent (FIELD_AGENT OR ADMIN) */}
        <Route
          path="/agent"
          element={
            <RoleProtectedRoute allowedRoles={["FIELD_AGENT", "ADMIN"]}>
              <FieldAgentDashboard />
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/agent/dashboard"
          element={
            <RoleProtectedRoute allowedRoles={["FIELD_AGENT", "ADMIN"]}>
              <FieldAgentDashboard />
            </RoleProtectedRoute>
          }
        />

        {/* ✅ Vendor (VENDOR OR ADMIN) */}
        <Route
          path="/vendor"
          element={
            <RoleProtectedRoute allowedRoles={["VENDOR", "ADMIN"]}>
              <VendorLayout />
            </RoleProtectedRoute>
          }
        >
          <Route index element={<IncomingRequests />} />
          <Route path="incoming" element={<IncomingRequests />} />
          <Route path="pickups" element={<Pickups />} />
          <Route path="agents" element={<Agents />} />
          <Route path="register-agent" element={<RegisterAgent />} />
          <Route path="agent-analytics" element={<AgentAnalytics />} />
          <Route path="profile" element={<VendorProfile />} />
        </Route>

        {/* ✅ Seller/User (USER OR ADMIN) */}
        <Route
          path="/seller"
          element={
            <RoleProtectedRoute allowedRoles={["USER", "ADMIN"]}>
              <SellerLayout />
            </RoleProtectedRoute>
          }
        >
          <Route index element={<SellerDashboardNew />} />
          <Route path="dashboard" element={<SellerDashboardNew />} />

          <Route
            path="upload"
            element={
              <ProtectedRoute>
                <UploadPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="listings"
            element={
              <ProtectedRoute>
                <MyListings />
              </ProtectedRoute>
            }
          />
          <Route
            path="pickup-status"
            element={
              <ProtectedRoute>
                <PickupStatus />
              </ProtectedRoute>
            }
          />
          <Route
            path="profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
