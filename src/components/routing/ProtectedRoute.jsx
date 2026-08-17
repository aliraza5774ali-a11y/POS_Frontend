import React from "react";
import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import usePermissions from "../../hooks/usePermissions";

export default function ProtectedRoute({ children, permission, anyOf, allOf, adminOnly = false }) {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { can, canAny, canAll, role } = usePermissions();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && role !== "admin") {
    return <Navigate to="/no-access" replace />;
  }

  if (permission && !can(permission)) {
    return <Navigate to="/no-access" replace />;
  }

  if (anyOf && !canAny(anyOf)) {
    return <Navigate to="/no-access" replace />;
  }

  if (allOf && !canAll(allOf)) {
    return <Navigate to="/no-access" replace />;
  }

  return children;
}