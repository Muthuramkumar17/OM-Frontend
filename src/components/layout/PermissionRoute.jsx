import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { usePermission } from "../../hooks/usePermission.js";
import Loader from "../common/Loader.jsx";
import { getPermissionHomeRoute } from "../../constants/routes.js";

export default function PermissionRoute({ module, action = "READ", children }) {
  const { isReady, isAuthenticated, user } = useAuth();
  const { can } = usePermission();
  const location = useLocation();
  if (!isReady) return <Loader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const resolvedModule = typeof module === "function" ? module(location) : module;
  const modules = Array.isArray(resolvedModule) ? resolvedModule : [resolvedModule];
  if (modules.some((item) => can(item, action))) return children;
  return <Navigate to={getPermissionHomeRoute(user?.roleId?.permissions)} replace />;
}
