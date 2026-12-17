/**
 * @file ProtectedRoute.jsx
 * @description Blocks unauthenticated users and waits for session restore.
 */
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLocation } from "react-router-dom";
import { ROUTES } from "../../constants/routes.js";
import { getPermissionHomeRoute } from "../../constants/routes.js";
import Loader from "../common/Loader.jsx";
import { FEATURE_FLAGS } from "../../constants/Content.js";

const isDisabledFeaturePath = (pathname) => (
  (!FEATURE_FLAGS.subscriptions && (pathname.includes("subscription") || pathname.includes("recurring-service"))) ||
  (!FEATURE_FLAGS.oneTimeServices && pathname.includes("one-time-service"))
);

/** Renders children only when a session exists. */
export const ProtectedRoute = ({ children }) => {
  const { isReady, isAuthenticated, user } = useAuth();
  const location = useLocation();
  if (!isReady) return <Loader />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />;
  if (isDisabledFeaturePath(location.pathname)) {
    return <Navigate to={getPermissionHomeRoute(user?.roleId?.permissions)} replace />;
  }
  return children;
};

export const HomeRedirect = () => {
  const { user } = useAuth();
  return <Navigate to={getPermissionHomeRoute(user?.roleId?.permissions)} replace />;
};

export default ProtectedRoute;
