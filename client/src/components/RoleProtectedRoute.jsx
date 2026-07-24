import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getRole, isAuthenticated } from "../utils/role";

/**
 * Uses localStorage-backed session (not only React context) so tab switches / focus
 * do not incorrectly send users to /unauthorized.
 */
export default function RoleProtectedRoute({ allowedRoles = [], children }) {
  const location = useLocation();

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) {
    return children;
  }

  const currentRole = getRole();
  const allowed = allowedRoles.map((r) => String(r).toUpperCase());

  if (!allowed.includes(currentRole)) {
    return (
      <Navigate
        to="/unauthorized"
        replace
        state={{
          from: location.pathname,
          role: currentRole,
          allowedRoles: allowed,
        }}
      />
    );
  }

  return children;
}
