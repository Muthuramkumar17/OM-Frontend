/**
 * @file routes.js
 * @description Path constants for the route tree and sidebar.
 */

export const ROUTES = {
  LOGIN: "/login",
  ADMIN_LOGIN: "/admin/login",
  STAFF_LOGIN: "/staff/login",
  TECHNICIAN_LOGIN: "/technician/login",
  ADMIN_DASHBOARD: "/admin/dashboard",
  STAFF_DASHBOARD: "/staff/dashboard",
  TECHNICIAN_TODAY: "/technician/today",
  ADMIN_ORDERS: "/admin/orders",
  ADMIN_ORDER_NEW: "/admin/orders/new",
  ADMIN_ORDER_CALENDAR: "/admin/orders/calendar",
  ADMIN_ORDER_SETTINGS: "/admin/orders/settings",
  ADMIN_SUBSCRIPTIONS: "/admin/subscriptions",
  ADMIN_SUBSCRIPTION_NEW: "/admin/subscriptions/new",
  ADMIN_VISITS: "/admin/visits",
  ADMIN_CALENDAR: "/admin/calendar",
  ADMIN_CALENDAR_PRODUCT: "/admin/calendar/product-installation",
  ADMIN_CALENDAR_ONE_TIME: "/admin/calendar/one-time-service",
  ADMIN_CALENDAR_RECURRING: "/admin/calendar/recurring-service",
  ADMIN_CUSTOMERS: "/admin/customers",
  ADMIN_TECHNICIANS: "/admin/technicians",
  ADMIN_CATALOG: "/admin/catalog",
  ADMIN_PRODUCT_VARIANTS: "/admin/product-variants",
  ADMIN_MASTERS: "/admin/masters",
  ADMIN_USERS: "/admin/users",
  ADMIN_ROLES: "/admin/roles-permissions",
  ADMIN_AUDIT: "/admin/audit",
  STAFF_ORDERS: "/staff/orders",
  STAFF_ORDER_NEW: "/staff/orders/new",
  STAFF_ORDER_CALENDAR: "/staff/orders/calendar",
  STAFF_ORDER_SETTINGS: "/staff/orders/settings",
  STAFF_SUBSCRIPTIONS: "/staff/subscriptions",
  STAFF_SUBSCRIPTION_NEW: "/staff/subscriptions/new",
  STAFF_CUSTOMERS: "/staff/customers",
  STAFF_CALENDAR: "/staff/calendar",
  STAFF_CALENDAR_PRODUCT: "/staff/calendar/product-installation",
  STAFF_CALENDAR_ONE_TIME: "/staff/calendar/one-time-service",
  STAFF_CALENDAR_RECURRING: "/staff/calendar/recurring-service",
  TECHNICIAN_CALENDAR: "/technician/calendar",
  TECHNICIAN_AVAILABILITY: "/technician/availability",
  TECHNICIAN_HISTORY: "/technician/history",
  TECHNICIAN_PROFILE: "/technician/profile",
  ACCOUNT_ORDERS: "/account/orders",
  ACCOUNT_SUBSCRIPTIONS: "/account/subscriptions",
  ACCOUNT_PROFILE: "/account/profile",
  DASHBOARD: "/dashboard",
  ORDERS: "/orders",
  ORDER_NEW: "/orders/new",
  ORDER_CALENDAR: "/orders/calendar",
  ORDER_SETTINGS: "/orders/settings",
  SUBSCRIPTIONS: "/subscriptions",
  SUBSCRIPTION_NEW: "/subscriptions/new",
  INVOICES: "/invoices",
  REPORTS: "/reports",
  VISITS: "/visits",
  BOOKING_CALENDAR: "/visits/calendar",
  CALENDAR_PRODUCT: "/visits/calendar/product-installation",
  CALENDAR_ONE_TIME: "/visits/calendar/one-time-service",
  CALENDAR_RECURRING: "/visits/calendar/recurring-service",
  MY_VISITS: "/my-visits",
  CUSTOMERS: "/customers",
  TECHNICIANS: "/technicians",
  USERS: "/users",
  ROLE_PERMISSIONS: "/roles/permissions",
  AUDIT: "/audit",
  ACCOUNT: "/account",
  MASTER: "/catalog/:resourceKey",
  PRODUCT_VARIANTS: "/catalog/products/:productId/variants",
};

/** Builds a catalog path for a master resource key. */
export const masterPath = (resourceKey) => `/catalog/${resourceKey}`;
const permissionHomeRoutes = [
  ["DASHBOARD", ROUTES.DASHBOARD],
  ["ORDERS", ROUTES.ORDERS],
  ["VISITS", ROUTES.VISITS],
  ["CUSTOMERS", ROUTES.CUSTOMERS],
  ["TECHNICIANS", ROUTES.TECHNICIANS],
  ["PRODUCTS", masterPath("products")],
  ["USERS", ROUTES.USERS],
  ["INVOICES", ROUTES.INVOICES],
  ["REPORTS", ROUTES.REPORTS],
  ["AUDIT_LOGS", ROUTES.AUDIT],
];

export const getPermissionHomeRoute = (permissions) =>
  permissionHomeRoutes.find(
    ([module]) => permissions?.[module]?.canView === true,
  )?.[1] || ROUTES.LOGIN;

export default ROUTES;

