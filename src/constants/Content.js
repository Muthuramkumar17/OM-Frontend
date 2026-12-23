/**
 * @file Content.js
 * @description All hard-coded copy, table columns, form fields, and master CRUD config.
 */

export const APP = {
  NAME: "Order Management",
  TIMEZONE: "Asia/Kolkata",
  LOCALE: "en-IN",
  CURRENCY: "INR",
  TECHNICIAN_ROLE_NAME: "Technician",
  TOKEN_KEY: "token",
};

export const FEATURE_FLAGS = {
  subscriptions: false,
  oneTimeServices: false,
  products: true,
  technicians: true,
};

export const NAV = {
  GROUPS: {
    OPERATIONS: "Operations",
    PEOPLE: "People",
    CATALOG: "Catalog & configuration",
    CONTROL: "Control",
  },
  DASHBOARD: "Dashboard",
  ORDERS: "Orders",
  SUBSCRIPTIONS: "Subscriptions",
  VISITS: "Visits",
  ORDERS_CALENDAR: "Orders calendar",
  MY_VISITS: "My Visits",
  CUSTOMERS: "Customers",
  TECHNICIANS: "Technicians",
  USERS: "Users",
  AUDIT: "Audit logs",
  ACCOUNT: "Account",
};

export const CALENDAR_MODES = {
  PRODUCT_INSTALLATION: "PRODUCT_INSTALLATION",
  ONE_TIME_SERVICE: "ONE_TIME_SERVICE",
  RECURRING_SERVICE: "RECURRING_SERVICE",
};

export const CALENDAR_MODE_LABELS = {
  PRODUCT_INSTALLATION: "Product Installation Calendar",
  ONE_TIME_SERVICE: "One-Time Service Calendar",
  RECURRING_SERVICE: "Recurring Service Calendar",
};

export const COMMON = {
  SAVE: "Save",
  CREATE: "Create",
  CANCEL: "Cancel",
  DELETE: "Deactivate",
  ACTIVATE: "Activate",
  ACTIVATED: "Activated.",
  SERIAL_NUMBER: "S.No",
  EDIT: "Edit",
  SEARCH: "Search",
  RETRY: "Retry",
  CLOSE: "Close",
  CONFIRM: "Confirm",
  LOADING: "Loading…",
  EMPTY: "Nothing to show yet.",
  SHOW_INACTIVE: "Show inactive",
  ACTIONS: "Actions",
  YES: "Yes",
  NO: "No",
  REQUIRED: "This field is required.",
  SUCCESS: "Saved.",
  DELETED: "Deactivated.",
  LOGOUT: "Log out",
  LIGHT: "Light mode",
  DARK: "Dark mode",
  PAGE: "Page",
  OF: "of",
};

export const LOGIN = {
  TITLE: "Sign in",
  SUBTITLE: "Deep Cleaning operations",
  EMAIL: "Email",
  PASSWORD: "Password",
  SUBMIT: "Sign in",
  ERROR: "Unable to sign in with those credentials.",
};

export const DASHBOARD = {
  TITLE: "Dashboard",
  KPI: {
    ordersToday: "Orders today",
    pendingOrders: "Pending orders",
    completedOrders: "Completed orders",
    jobsToday: "Visits today",
    activeSubscriptions: "Active subscriptions",
    availableTechnicians: "Available technicians",
    monthCollection: "Month collection",
  },
  FLOW_TITLE: "Today's Orders",
  FLOW_EMPTY: "No visits scheduled for today.",
  FLOW_COLUMNS: [
    { key: "property", label: "Property" },
    { key: "work", label: "Work" },
    { key: "technician", label: "Technician" },
    { key: "arrival", label: "Arrival", chip: true },
    { key: "workStatus", label: "Work", chip: true },
    { key: "followUp", label: "Follow-up", chip: true },
  ],
  LIFECYCLE_FALLBACK: "Job lifecycle",
  CATALOG_TITLE: "Explore Products",
  CATALOG_EMPTY: "No catalog items yet.",
  TELECALLER: {
    CREATE_ORDER: "Create order",
    CREATE_CUSTOMER: "Create customer",
    CREATE_SUBSCRIPTION: "Create subscription",
    PRODUCT_REFERENCE: "Product and price reference",
    CALENDAR: "Open calendar",
    PRODUCT_READ_ONLY: "You have read-only access to Product and Pricing information.",
  },
};

export const ORDERS = {
  TITLE: "Orders",
  NEW: "New order",
  SEARCH: "Search order number",
  STATUS: "Status",
  ALL_STATUSES: "All statuses",
  EMPTY: "No orders match the current filters.",
  CONFIRM: "Confirm order",
  CANCEL: "Cancel order",
  CHANGE_STATUS: "Change status",
  CANCEL_REASON: "Cancel reason",
  NOTE: "Note",
    SITE_VISIT_HINT: "This product requires a site visit. Price will be quoted after measurement.",
    SERVICE_DATE: "Service date",
    SERVICE_TIME: "Service start time",
    UNIT_PRICE: "Unit price",
    CGST: "CGST",
    SGST: "SGST",
    TOTAL: "Total",
  COLUMNS: [
    { key: "orderNumber", label: "Order" },
    { key: "customer.fullName", label: "Customer" },
    { key: "product.name", label: "Product" },
    { key: "quantity", label: "Qty" },
    { key: "totalAmount", label: "Total", currency: true },
    { key: "status", label: "Status", status: true },
    { key: "createdAt", label: "Created", datetime: true },
  ],
  WIZARD: {
    TITLE: "New order",
    CUSTOMER: "Customer",
    ADDRESS: "Address",
    PRODUCT: "Product",
    QUANTITY: "Quantity",
    DATE: "Date",
    SLOT: "Time slot",
    QUOTE: "Quote",
    SUBMIT: "Create order",
    NO_SLOTS: "No slots available for this date.",
    NO_ADDRESSES: "This customer has no active addresses.",
  },
  DETAIL: {
    HISTORY: "Status history",
    VISITS: "Visits",
    PRICE: "Price snapshot",
    UNALLOCATED: "Unallocated",
    STAGE: "Current stage",
    NEXT_ACTION: "Next action",
    SCHEDULED_VISITS: "Scheduled visits",
    TIMELINE: "Order timeline",
  },
};

export const BOOKING_UI = {
  PRODUCT_TITLE: "New Product Order",
  PRODUCT_DESCRIPTION: "Select a product, configure its options and schedule the required visit or installation.",
  ONE_TIME_TITLE: "New One-Time Service Booking",
  ONE_TIME_DESCRIPTION: "Choose a service and schedule a single visit for the customer.",
  RECURRING_TITLE: "New Recurring Service Subscription",
  RECURRING_DESCRIPTION: "Configure a recurring service plan, frequency and preferred schedule.",
  PRODUCT_OPTION: "Configure products, variants and installation requirements.",
  SERVICE_OPTION: "Book one-time or recurring customer services.",
  ONE_TIME_OPTION: "Schedule a single service visit.",
  RECURRING_OPTION: "Create a repeating service plan and scheduled visits.",
  SUMMARY_EMPTY: "Select a product or service to see the booking summary.",
};

export const SUBSCRIPTIONS = {
  TITLE: "Subscriptions",
  NEW: "New subscription",
  SEARCH: "Search subscription number",
  EMPTY: "No subscriptions match the current filters.",
  CANCEL: "Cancel subscription",
  COLUMNS: [
    { key: "subscriptionNumber", label: "Subscription" },
    { key: "customer.fullName", label: "Customer" },
    { key: "productId.productName", label: "Product" },
    { key: "subscriptionPlan.name", label: "Plan" },
    { key: "totalAmount", label: "Total", currency: true },
    { key: "status", label: "Status", status: true },
    { key: "isCompleted", label: "Completed", boolean: true },
    { key: "startDate", label: "Start", date: true },
  ],
  WIZARD: {
    TITLE: "New subscription",
    PLAN: "Plan",
    BATHROOM: "Bathroom count",
    PROPERTY: "Property size",
    TERM: "Term",
    FREQUENCY: "Frequency",
    START: "Start date",
    SLOT: "Preferred start time",
    SUBMIT: "Create subscription",
  },
};

export const VISITS = {
  TITLE: "Visits",
  MY_TITLE: "My visits",
  EMPTY: "No visits match the current filters.",
  DATE: "Date",
  STATUS: "Status",
  TYPE: "Type",
  TECHNICIAN: "Technician",
  START: "Start",
  COMPLETE: "Complete",
  CANCEL: "Cancel visit",
  ALLOCATE: "Allocate",
  REASSIGN: "Reassign",
  UNALLOCATED: "Unallocated",
  SITE_REPORT: "Site report",
  NOTES: "Notes",
  WIDTH: "Width",
  HEIGHT: "Height",
  UNIT: "Unit",
  QUOTED: "Quoted amount",
  REASON: "Reason",
  COLUMNS: [
    { key: "sequenceNo", label: "#" },
    { key: "visitType", label: "Type", status: true },
    { key: "customer.fullName", label: "Customer" },
    { key: "scheduledStart", label: "Start", datetime: true },
    { key: "scheduledEnd", label: "End", time: true },
    { key: "status", label: "Status", status: true },
    { key: "isCompleted", label: "Done", boolean: true },
  ],
};

export const CUSTOMERS = {
  TITLE: "Customers",
  NEW: "New customer",
  EMPTY: "No customers yet.",
  ADDRESSES: "Addresses",
  ADD_ADDRESS: "Add address",
  SET_DEFAULT: "Set default",
  DEFAULT: "Default",
  COLUMNS: [
    { key: "fullName", label: "Name" },
    { key: "mobile", label: "Mobile" },
    { key: "email", label: "Email" },
    { key: "isActive", label: "Active", boolean: true },
  ],
  FIELDS: [
    { name: "fullName", label: "Full name", type: "text", required: true },
    { name: "mobile", label: "Mobile", type: "text", required: true },
    { name: "alternateMobile", label: "Alternate mobile", type: "text" },
    { name: "email", label: "Email", type: "text" },
    { name: "notes", label: "Notes", type: "text" },
  ],
  ADDRESS_FIELDS: [
    { name: "label", label: "Label", type: "select", optionsKey: "labels" },
    { name: "doorNo", label: "Door no.", type: "text", required: true },
    { name: "apartmentName", label: "Apartment", type: "text" },
    { name: "street", label: "Street", type: "text", required: true },
    { name: "area", label: "Area", type: "text", required: true },
    { name: "city", label: "City", type: "text", required: true },
    { name: "district", label: "District", type: "text", required: true },
    { name: "state", label: "State", type: "text", required: true },
    { name: "pincode", label: "Pincode", type: "text", required: true },
    { name: "landmark", label: "Landmark", type: "text" },
  ],
  ADDRESS_LABELS: ["HOME", "OFFICE"],
};

export const TECHNICIANS = {
  TITLE: "Technicians",
  NEW: "New technician",
  EMPTY: "No technicians yet.",
  SKILLS: "Skills",
  COLUMNS: [
    { key: "name", label: "Name" },
    { key: "mobile", label: "Mobile" },
    { key: "email", label: "Email" },
    { key: "isAvailable", label: "Availability", availability: true },
    { key: "isActive", label: "Active", boolean: true },
  ],
  FIELDS: [
    {
      name: "name",
      label: "Name",
      type: "text",
      required: true,
    },
    { name: "mobile", label: "Mobile", type: "tel", required: true, maxLength: 10, pattern: "^[0-9]{10}$", validationMessage: "Enter a valid 10-digit mobile number." },
    { name: "email", label: "Email", type: "email", required: true, helperText: "This email is used for login. A temporary password is generated for a new technician." },
    {
      name: "temporaryPassword",
      label: "Temporary password",
      type: "password",
      minLength: 8,
      pattern: "^(?=.*[A-Za-z])(?=.*\\d).{8,}$",
      validationMessage:
        "Use at least 8 characters with at least one letter and one number.",
      helperText:
        "Optional: enter a password for the technician, or leave blank to generate one automatically.",
    },
    { name: "skillIds", label: "Skills", type: "multiselect", ref: "skills", required: true },
    { name: "isAvailable", label: "Available", type: "switch" },
  ],
};

export const USERS = {
  TITLE: "Users",
  NEW: "New user",
  EMPTY: "No users yet.",
  COLUMNS: [
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "roleId.roleName", label: "Role" },
    { key: "isActive", label: "Active", boolean: true },
    { key: "lastLoginAt", label: "Last login", datetime: true },
  ],
  FIELDS: [
    { name: "name", label: "User name", type: "text", required: true },
    { name: "email", label: "Email", type: "text", required: true },
    {
      name: "password",
      label: "Password",
      type: "password",
      requiredOnCreate: true,
      minLength: 8,
      pattern: "^(?=.*[A-Za-z])(?=.*\\d).{8,}$",
      validationMessage:
        "Use at least 8 characters with at least one letter and one number.",
    },
    { name: "roleId", label: "Role", type: "select", ref: "roles", required: true },
  ],
};

export const AUDIT = {
  TITLE: "Audit logs",
  EMPTY: "No audit rows match the filters.",
  ENTITY: "Entity",
  ACTION: "Action",
  USER: "User",
  FROM: "From",
  TO: "To",
  VIEW: "View changes",
  BEFORE: "Before",
  AFTER: "After",
  COLUMNS: [
    { key: "entity", label: "Entity" },
    { key: "action", label: "Action", status: true },
    { key: "performedBy.email", label: "User" },
    { key: "createdAt", label: "When", datetime: true },
  ],
};

export const CONFIRM = {
  DELETE_TITLE: "Deactivate this record?",
  DELETE_BODY: "It will be hidden from default lists. You can still view inactive rows.",
  CANCEL_TITLE: "Cancel this booking?",
  CANCEL_BODY: "Open visits will be cancelled and allocations released.",
};

export const VISIT_TYPES = ["SITE_VISIT", "SERVICE"];
export const AUDIT_ACTIONS = ["CREATE", "UPDATE", "DELETE"];

export const MASTER_CONFIG = {
  products: {
    endpoint: "products",
    title: "Products",
    search: true,
    searchFields: ["productName", "productCode", "hsnSac", "description"],
    columns: [
      { key: "productName", label: "Product Name" },
        { key: "hsnSac", label: "HSN/SAC" },
      { key: "description", label: "Description" },
      { key: "displayOrder", label: "Order" },
    ],
    fields: [
      {
        name: "productName",
        label: "Product name",
        type: "text",
        required: true,
        unique: true,
        uniqueMessage: "A product with this name already exists.",
      },
      {
        name: "hsnSac",
        label: "HSN/SAC",
        type: "text",
        minLength: 4,
        maxLength: 8,
        pattern: "^(?:[0-9]{4}|[0-9]{6}|[0-9]{8})$",
        validationMessage: "Enter a 4-, 6-, or 8-digit numeric HSN/SAC code.",
      },
      { name: "requiresSiteVisit", label: "Requires site visit", type: "switch" },
      { name: "imageFile", label: "Product image", type: "image", previewField: "imageUrl" },
      {
        name: "displayOrder",
        label: "Display order",
        type: "number",
        autoSequence: true,
      },
      { name: "description", label: "Description", type: "text" },
    ],
  },
  "product-attributes": {
    endpoint: "product-attributes",
    title: "Components",
    showInNavigation: false,
    sortByDisplayOrder: true,
    search: true,
    searchFields: ["attributeName", "productId"],
    columns: [
      { key: "attributeName", label: "Component Name" },
    ],
    fields: [
      { name: "productId", label: "Product name", type: "select", ref: "products", searchable: true, required: true },
      {
        name: "attributeName",
        label: "Component name",
        type: "text",
        required: true,
        pattern: "^(?=.*\\p{L})[\\p{L}\\p{N}\\s.'&()/+-]+$",
        patternFlags: "u",
        validationMessage: "Enter a component name using letters, numbers, and common separators.",
      },
    ],
  },
  "product-attribute-values": {
    endpoint: "product-attribute-values",
    title: "Component values",
    showInNavigation: false,
    sortByDisplayOrder: true,
    search: true,
    searchFields: ["attributeId.attributeName", "value"],
    columns: [
      { key: "attributeId.attributeName", label: "Component" },
      { key: "value", label: "Value" },
    ],
    fields: [
      { name: "attributeId", label: "Component", type: "select", ref: "product-attributes", required: true },
      {
        name: "value",
        label: "Value",
        type: "text",
        required: true,
        minLength: 1,
        maxLength: 100,
        pattern: "^(?=.*\\p{L})[\\p{L}\\p{N}\\s.'&()/+-]+$",
        patternFlags: "u",
        validationMessage: "Enter a valid component value.",
        uniqueWithin: "attributeId",
        uniqueMessage: "This value already exists for the selected component.",
      },
    ],
  },
  "subscription-plans": {
    endpoint: "subscriptions",
    title: "Subscription plans",
    search: true,
    searchFields: ["subscriptionName", "description"],
    columns: [
      { key: "subscriptionName", label: "Name" },
      { key: "description", label: "Description" },
      { key: "displayOrder", label: "Order" },
    ],
    fields: [
      { name: "subscriptionName", label: "Subscription name", type: "text", required: true },
      { name: "description", label: "Description", type: "text" },
      { name: "imageUrl", label: "Image URL", type: "text" },
      {
        name: "displayOrder",
        label: "Display order",
        type: "number",
        autoSequence: true,
      },
    ],
  },
  pricing: {
    endpoint: "product-pricings",
    title: "Pricing",
    search: true,
    searchFields: ["productVariantDisplay", "price"],
    columns: [
      { key: "productVariantDisplay", label: "Product and attributes", width: "64%", align: "left" },
      { key: "price", label: "Price", currency: true, width: "22%", align: "right" },
    ],
  },
  durations: {
    endpoint: "product-variants",
    title: "Durations",
    search: true,
    searchFields: ["productId.productName", "variantCombination", "durationMinutes", "bufferMinutes"],
    columns: [
      {
        key: "variantCombination",
        label: "Product variant",
        render: (row) => {
          const labels = (row.variantCombination || [])
            .map(({ attributeId, valueId }) => {
              const value = valueId?.value;
              return value
                ? attributeId?.attributeName
                  ? `${attributeId.attributeName}: ${value}`
                  : value
                : "";
            })
            .filter(Boolean);
          return labels.join(" · ") || "Standard";
        },
      },
      { key: "productId.productName", label: "Product" },
      { key: "durationMinutes", label: "Minutes" },
      { key: "bufferMinutes", label: "Buffer" },
    ],
    fields: [
      { name: "durationMinutes", label: "Minutes", type: "number", required: true, min: 1 },
      { name: "bufferMinutes", label: "Buffer minutes", type: "number", min: 0 },
    ],
  },
  "time-slots": {
    endpoint: "time-slots",
    title: "Time slots",
    search: true,
    searchFields: ["shift", "name", "startTime", "endTime"],
    columns: [
      { key: "shift", label: "Shift" },
      { key: "name", label: "Name" },
      { key: "startTime", label: "Start" },
      { key: "endTime", label: "End" },
    ],
    fields: [
      { name: "shift", label: "Shift name", type: "text", placeholder: "Day or Night" },
      {
        name: "name",
        label: "Name",
        type: "text",
        required: true,
        preserveCase: true,
      },
      { name: "startTime", label: "Start time", type: "time", required: true },
      { name: "endTime", label: "End time", type: "time", required: true },
    ],
  },
  taxes: {
    endpoint: "taxes",
    title: "Taxes",
    search: true,
    searchFields: ["state", "city", "cgstRate", "sgstRate"],
    columns: [
      { key: "state", label: "State" },
      { key: "city", label: "City" },
      { key: "cgstRate", label: "CGST %" },
      { key: "sgstRate", label: "SGST %" },
    ],
    fields: [
      { name: "state", label: "State", type: "text", required: true },
      { name: "city", label: "City", type: "text" },
      { name: "cgstRate", label: "CGST rate", type: "number", required: true, min: 0 },
      { name: "sgstRate", label: "SGST rate", type: "number", required: true, min: 0 },
    ],
  },
  states: {
    endpoint: "states",
    title: "Cities & States",
    search: true,
    searchFields: ["cityName", "districtName", "stateName", "pincode"],
    columns: [
      { key: "cityName", label: "City" },
      { key: "districtName", label: "District" },
      { key: "stateName", label: "State" },
      { key: "pincode", label: "Pincode" },
    ],
    fields: [
      {
        name: "cityName",
        label: "City",
        type: "text",
        required: true,
        pattern: "^[\\p{L}][\\p{L}\\s.'-]*$",
        patternFlags: "u",
        validationMessage: "Enter a valid city name.",
      },
      {
        name: "stateName",
        label: "State name",
        type: "select",
        optionsKey: "stateOptions",
        searchable: true,
        required: true,
      },
      {
        name: "districtName",
        label: "District",
        type: "select",
        optionsKey: "districtOptions",
        searchable: true,
        required: true,
        filterBy: "stateName",
        filterOptionAttr: "stateName",
      },
      {
        name: "pincode",
        label: "Pincode",
        type: "text",
        inputMode: "numeric",
        maxLength: 6,
        pattern: "^\\d{6}$",
        validationMessage: "Enter a valid 6-digit pincode.",
      },
    ],
  },
  "subscription-terms": {
    endpoint: "subscription-terms",
    title: "Subscription terms",
    search: true,
    searchFields: ["name", "months"],
    columns: [
      { key: "name", label: "Name" },
      { key: "months", label: "Months" },
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "months", label: "Months", type: "number", required: true },
    ],
  },
  "service-frequencies": {
    endpoint: "service-frequencies",
    title: "Service frequencies",
    search: true,
    searchFields: ["name", "intervalDays"],
    columns: [
      { key: "name", label: "Name" },
      { key: "intervalDays", label: "Interval days" },
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "intervalDays", label: "Interval days", type: "number", required: true },
    ],
  },
  "bathroom-counts": {
    endpoint: "bathroom-counts",
    title: "Bathroom Counts",
    search: true,
    searchFields: ["name", "count"],
    columns: [
      { key: "name", label: "Name" },
      { key: "count", label: "Count" },
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "count", label: "Count", type: "number", required: true },
    ],
  },
  "property-sizes": {
    endpoint: "property-sizes",
    title: "Property Sizes",
    search: true,
    searchFields: ["name", "bedrooms"],
    columns: [
      { key: "name", label: "Name" },
      { key: "bedrooms", label: "Bedrooms" },
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "bedrooms", label: "Bedrooms", type: "number", required: true },
    ],
  },
  skills: {
    endpoint: "skills",
    title: "Skills",
    search: true,
    searchFields: ["skillName", "description", "displayOrder"],
    columns: [
      { key: "skillName", label: "Name" },
      { key: "description", label: "Description" },
      { key: "displayOrder", label: "Order" },
    ],
    fields: [
      { name: "skillName", label: "Name", type: "text" },
      { name: "description", label: "Description", type: "text" },
      {
        name: "displayOrder",
        label: "Display order",
        type: "number",
        required: true,
        autoSequence: true,
      },
    ],
  },
  "service-types": {
    endpoint: "services",
    title: "Service types",
    search: true,
    searchFields: ["serviceName", "description"],
    columns: [
      { key: "serviceName", label: "Name" },
    ],
    fields: [
      { name: "serviceName", label: "Name", type: "text", required: true },
      { name: "description", label: "Description", type: "text" },
      { name: "imageUrl", label: "Image URL", type: "text" },
    ],
  },
  roles: {
    endpoint: "roles",
    title: "Roles",
    search: true,
    searchFields: ["roleName"],
    columns: [
      { key: "roleName", label: "Name" },
      { key: "canView", label: "View", boolean: true },
      { key: "canCreate", label: "Create", boolean: true },
      { key: "canUpdate", label: "Update", boolean: true },
      { key: "canDelete", label: "Delete", boolean: true },
    ],
    fields: [
      { name: "roleName", label: "Role name", type: "text", required: true },
      { name: "canView", label: "Can view", type: "switch" },
      { name: "canCreate", label: "Can create", type: "switch" },
      { name: "canUpdate", label: "Can update", type: "switch" },
      { name: "canDelete", label: "Can delete", type: "switch" },
    ],
  },
};

export const STATIC_OPTIONS = {
  productType: [
    { value: "RETAIL", label: "Retail" },
    { value: "SUBSCRIPTION", label: "Subscription" },
    { value: "BOTH", label: "Retail and subscription" },
  ],
  pricingBasis: [
    { value: "PROPERTY_SIZE", label: "Property size" },
    { value: "BATHROOM_COUNT", label: "Bathroom count" },
  ],
};

export default {
  APP,
  NAV,
  COMMON,
  LOGIN,
  DASHBOARD,
  ORDERS,
  SUBSCRIPTIONS,
  VISITS,
  CUSTOMERS,
  TECHNICIANS,
  USERS,
  AUDIT,
  CONFIRM,
  MASTER_CONFIG,
};
