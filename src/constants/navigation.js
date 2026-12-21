import { PERMISSION, PERMISSION_MODULE } from "./permissions.js";
import { ROUTES, masterPath } from "./routes.js";

export const NAVIGATION = [
  {
    group: "OPERATIONS",
    items: [
      { id: "dashboard", label: "Dashboard", path: ROUTES.DASHBOARD, module: PERMISSION_MODULE.DASHBOARD, iconKey: "dashboard" },
      {
        id: "orders",
        label: "Orders",
        module: PERMISSION_MODULE.ORDERS,
        iconKey: "orders",
        defaultExpanded: true,
        children: [
          { id: "orders-list", label: "Orders List", path: ROUTES.ORDERS, module: PERMISSION_MODULE.ORDERS, iconKey: "ordersList" },
          { id: "order-new", label: "New Order", path: ROUTES.ORDER_NEW, module: PERMISSION_MODULE.ORDERS, action: PERMISSION.CREATE, iconKey: "orders", hidden: true },
          { id: "order-calendar", label: "Order Calendar", path: ROUTES.ORDER_CALENDAR, module: PERMISSION_MODULE.CALENDAR, iconKey: "orderCalendar" },
          { id: "order-settings", label: "Order Settings", path: ROUTES.ORDER_SETTINGS, module: PERMISSION_MODULE.SETTINGS, iconKey: "settings", hidden: true },
        ],
      },
      { id: "customers", label: "Customers", path: ROUTES.CUSTOMERS, module: PERMISSION_MODULE.CUSTOMERS, iconKey: "customers" },
      { id: "visits", label: "Site Visits & Installations", path: ROUTES.VISITS, module: PERMISSION_MODULE.VISITS, iconKey: "visits", hidden: true },
      { id: "calendar", label: "Scheduling Calendar", path: ROUTES.BOOKING_CALENDAR, module: PERMISSION_MODULE.CALENDAR, iconKey: "calendar", hidden: true },
      { id: "invoices", label: "Invoices", path: ROUTES.INVOICES, module: PERMISSION_MODULE.INVOICES, iconKey: "invoices" },
      { id: "reports", label: "Reports", path: ROUTES.REPORTS, module: PERMISSION_MODULE.REPORTS, iconKey: "reports", hidden: true },
    ],
  },
  {
    group: "CATALOG & CONFIGURATION",
    items: [
      { id: "products", label: "Products", path: masterPath("products"), module: PERMISSION_MODULE.PRODUCTS, iconKey: "products" },
      { id: "components", label: "Product Attributes", path: masterPath("product-attributes"), module: PERMISSION_MODULE.PRODUCT_ATTRIBUTES, iconKey: "serviceTypes" },
      { id: "pricing", label: "Pricing", path: masterPath("pricing"), module: PERMISSION_MODULE.PRICING, iconKey: "pricing" },
      { id: "time-slots", label: "Time Slots", path: masterPath("time-slots"), module: PERMISSION_MODULE.SCHEDULING, iconKey: "timeSlots" },
      { id: "taxes", label: "Taxes", path: masterPath("taxes"), module: PERMISSION_MODULE.SETTINGS, iconKey: "taxes" },
      { id: "states", label: "Cities & States", path: masterPath("states"), module: PERMISSION_MODULE.SETTINGS, iconKey: "states" },
    ],
  },
  {
    group: "PEOPLE & ADMINISTRATION",
    items: [
      { id: "technicians", label: "Technicians", path: ROUTES.TECHNICIANS, module: PERMISSION_MODULE.TECHNICIANS, iconKey: "technicians" },
      { id: "users", label: "Users", path: ROUTES.USERS, module: PERMISSION_MODULE.USERS, iconKey: "users" },
      { id: "role-permissions", label: "Roles & Permissions", path: ROUTES.ROLE_PERMISSIONS, module: PERMISSION_MODULE.ROLES, iconKey: "roles", hidden: true },
      { id: "audit", label: "Audit Logs", path: ROUTES.AUDIT, module: PERMISSION_MODULE.AUDIT_LOGS, iconKey: "audit" },
    ],
  },
];

export default NAVIGATION;
