import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ROUTES } from "./constants/routes.js";
import { getMasterPermissionModule, PERMISSION, PERMISSION_MODULE } from "./constants/permissions.js";
import ProtectedRoute, { HomeRedirect } from "./components/layout/ProtectedRoute.jsx";
import AppLayout from "./components/layout/AppLayout.jsx";
import PermissionRoute from "./components/layout/PermissionRoute.jsx";
import Loader from "./components/common/Loader.jsx";

const Login = lazy(() => import("./pages/Login.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const Order = lazy(() => import("./pages/Order.jsx"));
const Invoices = lazy(() => import("./pages/Invoices.jsx"));
const Reports = lazy(() => import("./pages/Reports.jsx"));
const Visits = lazy(() => import("./pages/Visits.jsx"));
const Customers = lazy(() => import("./pages/Customers.jsx"));
const Technicians = lazy(() => import("./pages/Technicians.jsx"));
const Users = lazy(() => import("./pages/Users.jsx"));
const Audit = lazy(() => import("./pages/Audit.jsx"));
const Masters = lazy(() => import("./components/masters/Masters.jsx"));
const ProductVariants = lazy(() => import("./pages/ProductVariants.jsx"));

const App = () => (
  <Suspense fallback={<Loader />}>
    <Routes>
    <Route path={ROUTES.LOGIN} element={<Login />} />
    <Route path={ROUTES.ADMIN_LOGIN} element={<Login />} />
    <Route path={ROUTES.STAFF_LOGIN} element={<Login />} />
    <Route path={ROUTES.TECHNICIAN_LOGIN} element={<Login />} />

    <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
      <Route index element={<HomeRedirect />} />
      <Route path={ROUTES.DASHBOARD} element={<PermissionRoute module={PERMISSION_MODULE.DASHBOARD}><Dashboard /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_DASHBOARD} element={<PermissionRoute module={PERMISSION_MODULE.DASHBOARD}><Dashboard /></PermissionRoute>} />
      <Route path={ROUTES.STAFF_DASHBOARD} element={<PermissionRoute module={PERMISSION_MODULE.DASHBOARD}><Dashboard /></PermissionRoute>} />

      <Route path={ROUTES.ORDERS} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_ORDERS} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute>} />
      <Route path={ROUTES.STAFF_ORDERS} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute>} />
      <Route path={ROUTES.ORDER_NEW} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS} action={PERMISSION.CREATE}><Order /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_ORDER_NEW} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS} action={PERMISSION.CREATE}><Order /></PermissionRoute>} />
      <Route path={ROUTES.STAFF_ORDER_NEW} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS} action={PERMISSION.CREATE}><Order /></PermissionRoute>} />
      <Route path={ROUTES.ORDER_CALENDAR} element={<PermissionRoute module={PERMISSION_MODULE.CALENDAR}><Order /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_ORDER_CALENDAR} element={<PermissionRoute module={PERMISSION_MODULE.CALENDAR}><Order /></PermissionRoute>} />
      <Route path={ROUTES.STAFF_ORDER_CALENDAR} element={<PermissionRoute module={PERMISSION_MODULE.CALENDAR}><Order /></PermissionRoute>} />
      <Route path={ROUTES.ORDER_SETTINGS} element={<PermissionRoute module={PERMISSION_MODULE.SETTINGS}><Order /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_ORDER_SETTINGS} element={<PermissionRoute module={PERMISSION_MODULE.SETTINGS}><Order /></PermissionRoute>} />
      <Route path={ROUTES.STAFF_ORDER_SETTINGS} element={<PermissionRoute module={PERMISSION_MODULE.SETTINGS}><Order /></PermissionRoute>} />

      <Route path={ROUTES.BOOKING_CALENDAR} element={<PermissionRoute module={PERMISSION_MODULE.CALENDAR}><Order /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_CALENDAR} element={<PermissionRoute module={PERMISSION_MODULE.CALENDAR}><Order /></PermissionRoute>} />
      <Route path={ROUTES.STAFF_CALENDAR} element={<PermissionRoute module={PERMISSION_MODULE.CALENDAR}><Order /></PermissionRoute>} />
      <Route path={ROUTES.VISITS} element={<PermissionRoute module={[PERMISSION_MODULE.VISITS, PERMISSION_MODULE.SITE_VISITS, PERMISSION_MODULE.INSTALLATIONS]}><Visits /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_VISITS} element={<PermissionRoute module={[PERMISSION_MODULE.VISITS, PERMISSION_MODULE.SITE_VISITS, PERMISSION_MODULE.INSTALLATIONS]}><Visits /></PermissionRoute>} />

      <Route path={ROUTES.CUSTOMERS} element={<PermissionRoute module={PERMISSION_MODULE.CUSTOMERS}><Customers /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_CUSTOMERS} element={<PermissionRoute module={PERMISSION_MODULE.CUSTOMERS}><Customers /></PermissionRoute>} />
      <Route path={ROUTES.STAFF_CUSTOMERS} element={<PermissionRoute module={PERMISSION_MODULE.CUSTOMERS}><Customers /></PermissionRoute>} />
      <Route path={ROUTES.TECHNICIANS} element={<PermissionRoute module={PERMISSION_MODULE.TECHNICIANS}><Technicians /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_TECHNICIANS} element={<PermissionRoute module={PERMISSION_MODULE.TECHNICIANS}><Technicians /></PermissionRoute>} />
      <Route path={ROUTES.USERS} element={<PermissionRoute module={PERMISSION_MODULE.USERS}><Users /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_USERS} element={<PermissionRoute module={PERMISSION_MODULE.USERS}><Users /></PermissionRoute>} />
      <Route path={ROUTES.ROLE_PERMISSIONS} element={<Navigate to={ROUTES.DASHBOARD} replace />} />
      <Route path={ROUTES.ADMIN_ROLES} element={<Navigate to={ROUTES.DASHBOARD} replace />} />
      <Route path={ROUTES.AUDIT} element={<PermissionRoute module={PERMISSION_MODULE.AUDIT_LOGS}><Audit /></PermissionRoute>} />
      <Route path={ROUTES.ADMIN_AUDIT} element={<PermissionRoute module={PERMISSION_MODULE.AUDIT_LOGS}><Audit /></PermissionRoute>} />
      <Route path={ROUTES.INVOICES} element={<PermissionRoute module={PERMISSION_MODULE.INVOICES}><Invoices /></PermissionRoute>} />
      <Route path={ROUTES.REPORTS} element={<PermissionRoute module={PERMISSION_MODULE.REPORTS}><Reports /></PermissionRoute>} />
      <Route
        path={ROUTES.MASTER}
        element={(
          <PermissionRoute
            module={({ pathname }) => getMasterPermissionModule(pathname.split("/")[2])}
          >
            <Masters />
          </PermissionRoute>
        )}
      />
      <Route path={ROUTES.PRODUCT_VARIANTS} element={<PermissionRoute module={PERMISSION_MODULE.PRODUCT_VARIANTS}><ProductVariants /></PermissionRoute>} />
    </Route>

    <Route path="/" element={<Navigate to={ROUTES.LOGIN} replace />} />
    <Route path="*" element={<Navigate to={ROUTES.LOGIN} replace />} />
    </Routes>
  </Suspense>
);

export default App;
