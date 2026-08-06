import React from "react";
import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";

/**
 * Wrap any route element that needs a logged-in user:
 *   <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
 *
 * Pass adminOnly to also gate on role === 'admin' (e.g. Group management)
 * until the Day 2 rights engine replaces this with per-functionality checks.
 */
export default function RequireAuth({ children, adminOnly = false }) {
  const { isAuthenticated, role } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children;
}
