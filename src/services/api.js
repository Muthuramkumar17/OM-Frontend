import axios from "axios";

const DEFAULT_API_BASE_URL = "http://localhost:5000/api";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL;
const client = axios.create({ baseURL: API_BASE_URL, timeout: 90000 });
const MAX_GET_RETRIES = 2;
const RETRYABLE_STATUS_CODES = new Set([502, 503, 504]);
let unauthorizedHandler = null;
let notifyHandler = null;

export const resolveApiAssetUrl = (url) => {
  if (!url || !url.startsWith("/") || !/^https?:\/\//i.test(API_BASE_URL))
    return url;
  return `${new URL(API_BASE_URL).origin}${url}`;
};

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (
      axios.isCancel(error) ||
      error.code === "ERR_CANCELED" ||
      error.name === "CanceledError"
    ) {
      return Promise.reject(error);
    }
    const config = error.config;
    const retryCount = config?._readRetryCount || 0;
    const isGetRequest = config?.method?.toLowerCase() === "get";
    const isTimeout = ["ECONNABORTED", "ETIMEDOUT"].includes(error.code);
    const isTransientFailure =
      !isTimeout &&
      (!error.response || RETRYABLE_STATUS_CODES.has(error.response.status));

    if (isGetRequest && isTransientFailure && retryCount < MAX_GET_RETRIES) {
      config._readRetryCount = retryCount + 1;
      return client.request(config);
    }

    if (error.response?.status === 401) unauthorizedHandler?.();
    if (notifyHandler && error.response?.status >= 400)
      notifyHandler(
        error.response?.data?.message || "Request failed.",
        "error",
      );
    return Promise.reject(error);
  },
);

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};
export const setNotifyHandler = (handler) => {
  notifyHandler = handler;
};
export const get = async (url, config) => (await client.get(url, config)).data;
export const post = async (url, data, config) => {
  const result = (await client.post(url, data, config)).data;
  invalidateApiCache();
  return result;
};
export const put = async (url, data, config) => {
  const result = (await client.put(url, data, config)).data;
  invalidateApiCache();
  return result;
};
export const patch = async (url, data, config) => {
  const result = (await client.patch(url, data, config)).data;
  invalidateApiCache();
  return result;
};
export const del = async (url, config) => {
  const result = (await client.delete(url, config)).data;
  invalidateApiCache();
  return result;
};

const apiCache = new Map();
const CACHE_TTL_MS = 30000;
const cachedGet = async (key, fetcher, ttl = CACHE_TTL_MS) => {
  const hit = apiCache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.promise;
  const promise = Promise.resolve()
    .then(fetcher)
    .catch((err) => {
      apiCache.delete(key);
      throw err;
    });
  apiCache.set(key, { at: Date.now(), promise });
  return promise;
};
export const invalidateApiCache = (prefix = "") => {
  for (const key of apiCache.keys()) {
    if (!prefix || key.startsWith(prefix)) apiCache.delete(key);
  }
};

export const login = async (email, password) => {
  const response = await post("/auth/login", { email, password });
  return {
    token: response.token || response.data?.token,
    user: response.user || response.data?.user,
  };
};
export const getMe = async (config) => {
  const response = await get("/auth/profile", config);
  return response.data || response.user || response;
};
export const getDashboard = async () => {
  const summary = await getOrderSummary();
  const summaryData = summary.data || summary;
  return {
    data: {
      kpis: summaryData.kpis || {},
      todayOrders: summaryData.todayOrders || [],
    },
  };
};

export const listAuditLogs = (params) =>
  cachedGet(`audit-logs:${JSON.stringify(params || {})}`, () =>
    get("/audit-logs", { params }),
  );
export const createAuditLog = (payload) => post("/audit-logs", payload);
export const listCustomers = (params) =>
  cachedGet(`customers:${JSON.stringify(params || {})}`, () =>
    get("/customers", { params }),
  );
export const createCustomer = (payload) => post("/customers", payload);
export const updateCustomer = (id, payload) => put(`/customers/${id}`, payload);
export const removeCustomer = (id) => del(`/customers/${id}`);

export const listAddresses = async (customerId) => {
  const params = customerId ? { customer: customerId } : undefined;
  const response = await cachedGet(
    `addresses:${JSON.stringify(params || {})}`,
    () => get("/addresses", { params }),
  );
  const rows = response.data || [];
  const addresses = customerId
    ? rows.filter(
        (row) =>
          String(row.customer?._id || row.customer) === String(customerId) &&
          row.isActive !== false,
      )
    : rows;
  return { ...response, data: addresses };
};
export const getAddress = (id) => get(`/addresses/${id}`);
export const createAddress = (customerIdOrPayload, maybePayload) => {
  const payload =
    typeof customerIdOrPayload === "string"
      ? { ...maybePayload, customer: customerIdOrPayload }
      : {
          ...customerIdOrPayload,
          customer:
            customerIdOrPayload.customer || customerIdOrPayload.customerId,
        };
  delete payload.customerId;
  return post("/addresses", payload);
};
export const updateAddress = (id, payload) => put(`/addresses/${id}`, payload);
export const removeAddress = (id) => del(`/addresses/${id}`);
export const setDefaultAddress = (id) => put(`/addresses/${id}/default`, {});

export const listStates = (params) =>
  cachedGet(`states:${JSON.stringify(params || {})}`, () =>
    get("/states", { params }),
  );
export const listStateOptions = () =>
  listStates({ scope: "options", limit: 1000 });

export const listUsers = (params) => get("/users", { params });
export const createUser = (payload) => post("/users", payload);
export const updateUser = (id, payload) => put(`/users/${id}`, payload);
export const removeUser = (id) => del(`/users/${id}`);

export const listTechnicians = (params) =>
  cachedGet(`technicians:${JSON.stringify(params || {})}`, () =>
    get("/technicians", { params }),
  );
export const createTechnician = (payload) => post("/technicians", payload);
export const updateTechnician = (id, payload) =>
  put(`/technicians/${id}`, payload);
export const removeTechnician = (id) => del(`/technicians/${id}`);
export const listSkills = (params) =>
  cachedGet(`skills:${JSON.stringify(params || {})}`, () =>
    get("/skills", { params }),
  );
export const getMyTechnician = async () => {
  const response = await get("/technicians");
  return { ...response, data: response.data?.[0] || null };
};
export const getTechnicianSkills = async (id) => {
  const [technicianResponse, skillsResponse] = await Promise.all([
    get(`/technicians/${id}`),
    get("/skills"),
  ]);
  const selected = new Set(
    (technicianResponse.data?.skillIds || []).map(String),
  );
  return {
    data: (skillsResponse.data || []).map((skill) => ({
      skill: skill._id,
      name: skill.skillName,
      isSkilled: selected.has(String(skill._id)),
    })),
  };
};
export const putTechnicianSkills = (id, rows) =>
  updateTechnician(id, {
    skillIds: rows.filter((row) => row.isSkilled).map((row) => row.skill),
  });
export const setTechnicianAvailability = (id, isAvailable) =>
  updateTechnician(id, { isAvailable });

export const listOrders = (params) => get("/orders", { params });
export const getOrderSummary = () => get("/orders/summary");
export const getOrder = (id) => get(`/orders/${id}`);
export const getOrderWorkflow = (id) => get(`/orders/${id}/workflow`);
export const createOrder = (payload) => post("/orders", payload);
export const createOrderCheckout = (payload) =>
  post("/orders/checkout", payload);
export const createOrderDraftPayment = (payload) =>
  post("/orders/checkout", { ...payload, draftPaymentOnly: true });
export const updateOrder = (id, payload) => put(`/orders/${id}`, payload);
export const updateOrderFulfillmentGroup = (
  orderId,
  groupKey,
  payload,
  groupType,
) =>
  put(`/orders/${orderId}/fulfillment-groups/${encodeURIComponent(groupKey)}`, {
    ...payload,
    groupType,
  });
export const updateOrderSiteVisitQuote = (orderId, payload) =>
  put(`/orders/${orderId}/site-visit-quote`, payload);
export const cancelOrder = (id, payload = {}) => updateOrder(id, payload);
export const confirmOrder = (id, payload = {}) => updateOrder(id, payload);
export const patchOrderStatus = (id, payload) => updateOrder(id, payload);
export const listOrderStatuses = (params) =>
  cachedGet(`order-statuses:${JSON.stringify(params || {})}`, () =>
    get("/order-statuses", { params }),
  );
export const assignOrderTechnician = (orderId, payload) =>
  put(`/orders/${orderId}/assign-technician`, payload);
export const getAvailableSlots = async (params) =>
  get("/time-slots/available", { params });
export const getCatalogOptions = () =>
  cachedGet("catalog-options", () => get("/products/catalog-options"));
export const getProductOptions = (id) =>
  cachedGet(`product-options:${id}`, () => get(`/products/${id}/options`));
export const getQuote = async (payload) => {
  const [pricingResponse, taxResponse] = await Promise.all([
    cachedGet("product-pricings", () => get("/product-pricings")),
    cachedGet("taxes", () => get("/taxes")),
  ]);
  const match = (pricingResponse.data || []).find(
    (row) =>
      row.isActive !== false &&
      String(row.productVariantId?._id || row.productVariantId) ===
        String(payload.variantId),
  );
  const taxId = match?.taxId?._id || match?.taxId;
  const tax = taxId
    ? (taxResponse.data || []).find(
        (row) => row.isActive !== false && String(row._id) === String(taxId),
      )
    : null;
  const unitPrice = Number(match?.price || 0);
  const quantity = Number(payload.quantity || 1);
  const roundMoney = (value) =>
    Math.round((value + Number.EPSILON) * 100) / 100;
  const subtotal = roundMoney(unitPrice * quantity);
  const cgstRate = Number(tax?.cgstRate || 0);
  const sgstRate = Number(tax?.sgstRate || 0);
  const taxAmount = roundMoney((subtotal * (cgstRate + sgstRate)) / 100);
  return {
    data: {
      unitPrice,
      quantity,
      subtotal,
      cgstRate,
      sgstRate,
      cgstAmount: roundMoney((subtotal * cgstRate) / 100),
      sgstAmount: roundMoney((subtotal * sgstRate) / 100),
      taxAmount,
      totalAmount: roundMoney(subtotal + taxAmount),
    },
  };
};
export const getOrderInvoice = async (id, { includePayments = true } = {}) => {
  const [invoiceResponse, paymentResponse] = await Promise.all([
    get("/invoices", { params: { orderId: id } }),
    includePayments
      ? get("/payments", { params: { orderId: id } })
      : Promise.resolve({ data: [] }),
  ]);
  const invoices = invoiceResponse?.data || invoiceResponse?.items || [];
  const invoice =
    invoices.find(
      (item) => String(item.orderId?._id || item.orderId) === String(id),
    ) || null;
  return {
    data: {
      invoice,
      payments: paymentResponse?.data || paymentResponse?.items || [],
    },
  };
};
export const listInvoices = (params = {}) => get("/invoices", { params });
export const getInvoiceConfiguration = () =>
  cachedGet("invoice-configuration", () => get("/invoice-configuration"));
export const updateInvoiceConfiguration = (payload) =>
  put("/invoice-configuration", payload);
export const generateOrderInvoice = async (id, order = null) => {
  const existing = await getOrderInvoice(id, { includePayments: false });
  // Legacy zero-value invoices are invalid for site-visit orders. Let the
  // backend repair them once a valid quote has been saved.
  if (
    existing.data.invoice &&
    Number(existing.data.invoice.totalAmount || 0) > 0
  )
    return existing;

  const orderResponse = order ? { data: order } : await getOrder(id);
  const orderData = orderResponse?.data || orderResponse;
  if (!orderData)
    throw new Error("Unable to load the order for invoice generation.");
  const invoiceItems = (orderData?.items || []).map((item, index) => {
    const quantity = Number(item.quantity || 1);
    const unitPrice = Number(item.unitPrice || 0);
    const taxAmount = Number(item.taxAmount || 0);
    const lineTotal = Number(
      item.totalAmount ?? unitPrice * quantity + taxAmount,
    );
    const product = item.productId || item.product;
    const variant = item.variantId || item.variant;
    return {
      productId: product?._id || product?.id || product || null,
      variantId: variant?._id || variant?.id || variant || null,
      hsnSac: product?.hsnSac || product?.hsnCode || product?.sacCode || item.hsnSac || "",
      description:
        product?.productName ||
        product?.name ||
        item.productName ||
        `Order item ${index + 1}`,
      variantDescription: variant?.variantName || variant?.name || null,
      quantity,
      unitPrice,
      discount: 0,
      taxableAmount: Math.max(0, lineTotal - taxAmount),
      taxAmount,
      lineTotal,
    };
  });
  const customerId =
    orderData?.customerId?._id ||
    orderData?.customerId ||
    orderData?.customer?._id ||
    orderData?.customer;
  if (!customerId)
    throw new Error("Cannot generate an invoice without an order customer.");

  const subtotal = Number(
    orderData.subtotal ??
      invoiceItems.reduce((sum, item) => sum + item.taxableAmount, 0),
  );
  const taxAmount = Number(
    orderData.taxAmount ??
      invoiceItems.reduce((sum, item) => sum + item.taxAmount, 0),
  );
  const totalAmount = Number(orderData.totalAmount ?? subtotal + taxAmount);
  const amountPaid = Number(
    orderData.paidAmount ?? orderData.amountReceived ?? 0,
  );
  const response = await post("/invoices", {
    invoiceType: "ORDER",
    orderId: id,
    customerId,
    invoiceItems,
    subtotal,
    discount: Number(orderData.discountAmount || 0),
    roundOff: Number(orderData.roundOffAmount || 0),
    taxableAmount: subtotal,
    taxAmount,
    totalAmount,
    amountPaid,
    balanceDue: Math.max(0, totalAmount - amountPaid),
    status:
      orderData.paymentStatus ||
      (amountPaid >= totalAmount ? "PAID" : "UNPAID"),
    issuedAt: new Date().toISOString(),
    notes: orderData.notes || null,
  });
  return {
    data: {
      invoice: response?.data || response,
      payments: existing.data.payments,
    },
  };
};
export const recordOrderPayment = (orderId, payload) =>
  post("/payments", { orderId, ...payload });
export const updateOrderPaymentAdjustments = (orderId, payload) =>
  put(`/payments/order/${orderId}/adjustments`, payload);
export const saveOrderDraft = createOrder;

export const listSubscriptions = (params) => get("/subscriptions", { params });
export const getSubscription = (id) => get(`/subscriptions/${id}`);
export const updateSubscription = (id, payload) =>
  put(`/subscriptions/${id}`, payload);
export const createSubscription = (payload) => post("/subscriptions", payload);
export const saveSubscriptionDraft = createSubscription;
export const confirmSubscriptionDraft = (id, payload = {}) =>
  updateSubscription(id, { ...payload, status: "ACTIVE" });
export const cancelSubscription = (id, payload = {}) =>
  updateSubscription(id, { ...payload, status: "CANCELLED" });

export const listServiceSchedules = (params) =>
  get("/service-schedules", { params });
export const getServiceSchedule = (id) => get(`/service-schedules/${id}`);
export const createServiceSchedule = (payload) =>
  post("/service-schedules", payload);
export const updateServiceSchedule = (id, payload) =>
  put(`/service-schedules/${id}`, payload);
export const updateServiceScheduleStatus = (id, payload) =>
  updateServiceSchedule(id, payload);
export const listServices = (params) => get("/services", { params });
export const listServiceVariants = (params) =>
  get("/service-variants", { params });
export const listSubscriptionCatalog = (params) =>
  get("/subscriptions", { params });
export const listSubscriptionVariants = (params) =>
  get("/subscription-variants", { params });
export const listProductPricing = (params) =>
  get("/product-pricings", { params });
export const listServicePricing = (params) =>
  get("/service-pricings", { params });
export const listSubscriptionVariantPricing = (params) =>
  get("/subscription-pricings", { params });

export const listPaymentMethods = (params) =>
  cachedGet(`payment-methods:${JSON.stringify(params || {})}`, () =>
    get("/payment-methods", { params }),
  );
const hasProductImageFile = (payload) =>
  typeof File !== "undefined" && payload.imageFile instanceof File;
const toProductFormData = (payload) => {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (key === "imageFile" && hasProductImageFile(payload)) {
      formData.append("image", value);
    } else if (value !== undefined && value !== null) {
      formData.append(key, String(value));
    }
  });
  return formData;
};
export const listMaster = async (resource, params) => {
  const response = await cachedGet(
    `master:${resource}:${JSON.stringify(params || {})}`,
    () => get(`/${resource}`, { params }),
  );
  let rows = response.data || [];
  if (params?.includeInactive === true) {
    rows = rows.filter((row) => row.isActive === false);
  } else if (params?.includeInactive === false) {
    rows = rows.filter((row) => row.isActive !== false);
  }
  if (params?.productId && resource === "product-attributes") {
    rows = rows.filter(
      (row) =>
        String(row.productId?._id || row.productId) ===
        String(params.productId),
    );
  }
  if (params?.attributeId && resource === "product-attribute-values") {
    rows = rows.filter(
      (row) =>
        String(row.attributeId?._id || row.attributeId) ===
        String(params.attributeId),
    );
  }
  if (params?.productId && resource === "product-variants") {
    rows = rows.filter(
      (row) =>
        String(row.productId?._id || row.productId) ===
        String(params.productId),
    );
  }
  return { ...response, data: rows };
};
export const createMaster = (resource, payload) =>
  post(
    `/${resource}`,
    resource === "products" && hasProductImageFile(payload)
      ? toProductFormData(payload)
      : payload,
  );
export const updateMaster = (resource, id, payload) =>
  put(
    `/${resource}/${id}`,
    resource === "products" && hasProductImageFile(payload)
      ? toProductFormData(payload)
      : payload,
  );
export const removeMaster = (resource, id) => del(`/${resource}/${id}`);
export const setMasterActive = (resource, id, payload) =>
  put(
    `/${resource}/${id}`,
    payload && typeof payload === "object"
      ? payload
      : { isActive: payload === true },
  );

export const getProductAttributes = async (id) => {
  const response = await getProductOptions(id);
  return { ...response, data: response.data?.attributes || [] };
};
export const listProductVariants = async (productId) => {
  if (productId) {
    const response = await getProductOptions(productId);
    return { ...response, data: response.data?.variants || [] };
  }
  return listMaster("product-variants");
};
export const getProductTree = async (id) => {
  const [productResponse, attributesResponse, variantsResponse] =
    await Promise.all([
      get(`/products/${id}`),
      getProductAttributes(id),
      listMaster("product-variants", { productId: id }),
    ]);
  const pricingResponse = await listProductPricing({ limit: 1000 });
  const prices = pricingResponse.data || [];
  const variants = (variantsResponse.data || []).map((variant) => {
    const price = prices.find(
      (row) =>
        String(row.productVariantId?._id || row.productVariantId) ===
        String(variant._id),
    );
    return price
      ? {
          ...variant,
          price: price.price,
          retailPrice: price.price,
          subscriptionPrice: price.price,
          taxId: price.taxId,
        }
      : variant;
  });
  return {
    data: {
      product: productResponse.data,
      attributes: attributesResponse.data || [],
      variants,
    },
  };
};
export const createProductVariant = async (payload) => {
  const response = await post("/product-variants", {
    ...payload,
    durationMinutes: Number(payload.durationMinutes || 1),
    skillIds: payload.skillIds || [],
  });
  const price = payload.retailPrice ?? payload.subscriptionPrice;
  if (price !== null && price !== undefined && price !== "") {
    await post("/product-pricings", {
      productVariantId: response.data?._id,
      taxId: payload.taxId || undefined,
      price: Number(price),
    });
  }
  return response;
};
export const updateProductVariant = (id, payload) =>
  put(`/product-variants/${id}`, payload);
export const removeProductVariant = (id) => del(`/product-variants/${id}`);
export const getProductMasterPrice = getQuote;

const parseTimeInMinutes = (value) => {
  const match = String(value || "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (minutes > 59 || hours > 23) return null;
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
};

const formatTimeInMinutes = (value) => {
  const normalized = ((value % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
};

export const listVisits = async (params) => {
  // Orders are the source of truth for calendar appointments.
  const orderParams = { ...params };
  orderParams.view = "calendar";
  delete orderParams.status;
  delete orderParams.workflowGroup;
  const [ordersRes, timeSlotRes] = await Promise.all([
    listOrders(orderParams),
    listMaster("time-slots"),
  ]);
  const orders = ordersRes.data || ordersRes.items || [];
  const timeSlots = timeSlotRes.data || timeSlotRes.items || [];
  const slotsById = new Map(timeSlots.map((slot) => [String(slot._id), slot]));

  const items = orders
    .map((order) => {
      const visitFirst = order.workflow?.flow === "SITE_VISIT";
      const preferredGroupType = visitFirst ? "SITE_VISIT" : "DELIVERY";
      const scheduleGroup =
        order.fulfillmentGroups?.find(
          (group) => group.type === preferredGroupType,
        ) || order.fulfillmentGroups?.[0];
      const installationScheduleGroup = order.fulfillmentGroups?.find(
        (group) => group.type === "DELIVERY",
      );
      const workflow = scheduleGroup?.workflow || order.workflow;
      const visitType = scheduleGroup?.type || preferredGroupType;
      const isSiteVisit = visitType === "SITE_VISIT";
      const scheduledDateValue =
        (isSiteVisit
          ? order.siteVisitDate || scheduleGroup?.date
          : order.installationDate ||
            order.preferredDeliveryDate ||
            scheduleGroup?.date) ||
        order.siteVisitDate ||
        order.preferredDeliveryDate ||
        scheduleGroup?.date ||
        order.createdAt;
      const date = new Date(scheduledDateValue || Date.now());
      const scheduledDate = Number.isNaN(date.getTime())
        ? null
        : date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      const installationDateValue =
        installationScheduleGroup?.date ||
        order.installationDate ||
        order.preferredDeliveryDate ||
        null;
      const installationDate = installationDateValue
        ? new Date(installationDateValue)
        : null;
      const installationScheduledDate =
        installationDate && !Number.isNaN(installationDate.getTime())
          ? installationDate.toLocaleDateString("en-CA", {
              timeZone: "Asia/Kolkata",
            })
          : null;
      const timeSlotRef =
        (isSiteVisit
          ? order.siteVisitTimeSlotId || scheduleGroup?.timeSlotId
          : order.installationTimeSlotId ||
            order.preferredTimeSlotId ||
            scheduleGroup?.timeSlotId) ||
        order.siteVisitTimeSlotId ||
        order.preferredTimeSlotId ||
        scheduleGroup?.timeSlotId;
      const timeSlot =
        timeSlotRef && typeof timeSlotRef === "object" && timeSlotRef.startTime
          ? timeSlotRef
          : slotsById.get(String(timeSlotRef)) || null;
      const installationTimeSlotRef =
        installationScheduleGroup?.timeSlotId ||
        order.installationTimeSlotId ||
        order.preferredTimeSlotId;
      const installationTimeSlot =
        installationTimeSlotRef &&
        typeof installationTimeSlotRef === "object" &&
        installationTimeSlotRef.startTime
          ? installationTimeSlotRef
          : slotsById.get(String(installationTimeSlotRef)) || null;
      const legacyStart = order.scheduledTime?.split(/\s*[-–]\s*/)[0];
      const scheduledStartTime =
        (isSiteVisit
          ? order.siteVisitStartTime || scheduleGroup?.startTime
          : order.installationStartTime ||
            order.preferredStartTime ||
            scheduleGroup?.startTime) || order.siteVisitStartTime;
      const scheduledEndTime =
        (isSiteVisit
          ? order.siteVisitEndTime || scheduleGroup?.endTime
          : order.installationEndTime ||
            order.preferredEndTime ||
            scheduleGroup?.endTime) || order.siteVisitEndTime;
      const installationStartTime =
        installationScheduleGroup?.startTime ||
        order.installationStartTime ||
        order.preferredStartTime;
      const installationEndTime =
        installationScheduleGroup?.endTime ||
        order.installationEndTime ||
        order.preferredEndTime;
      const installationStartMinutes = parseTimeInMinutes(
        installationStartTime || installationTimeSlot?.startTime,
      );
      const installationEndMinutes = parseTimeInMinutes(
        installationEndTime || installationTimeSlot?.endTime,
      );
      const startMinutes = parseTimeInMinutes(
        scheduledStartTime || timeSlot?.startTime || legacyStart,
      );
      const endMinutes = parseTimeInMinutes(
        scheduledEndTime || timeSlot?.endTime,
      );
      const toIstInstant = (minutes) =>
        new Date(
          Date.parse(`${scheduledDate}T00:00:00+05:30`) + minutes * 60000,
        ).toISOString();
      const installationTimeSlotLabel =
        installationStartMinutes !== null && installationEndMinutes !== null
          ? `${formatTimeInMinutes(installationStartMinutes)} - ${formatTimeInMinutes(installationEndMinutes)}`
          : installationStartMinutes !== null
            ? formatTimeInMinutes(installationStartMinutes)
            : installationEndMinutes !== null
              ? formatTimeInMinutes(installationEndMinutes)
              : null;
      const installationScheduledStart =
        installationScheduledDate && installationStartMinutes !== null
          ? new Date(
              Date.parse(`${installationScheduledDate}T00:00:00+05:30`) +
                installationStartMinutes * 60000,
            ).toISOString()
          : null;
      const slotString =
        startMinutes !== null
          ? `${formatTimeInMinutes(startMinutes)}${endMinutes !== null ? ` - ${formatTimeInMinutes(endMinutes)}` : ""}`
          : null;
      const visitStatus = workflow?.currentStatus;

      return {
        _id: order._id,
        order: {
          _id: order._id,
          orderNumber: order.orderNumber,
          totalAmount: order.totalAmount,
          status: order.status,
          items: (order.items || []).filter(
            (item) =>
              !item.scheduleGroupKey ||
              item.scheduleGroupKey === scheduleGroup?.key,
          ),
        },
        customer: order.customerId,
        technician: scheduleGroup?.technicianId || order.technicianId || null,
        installationTechnician:
          installationScheduleGroup?.technicianId || order.technicianId || null,
        installationItems: (order.items || []).filter(
          (item) =>
            !item.scheduleGroupKey ||
            !installationScheduleGroup ||
            item.scheduleGroupKey === installationScheduleGroup.key,
        ),
        installationStatus:
          installationScheduleGroup?.workflow?.currentStatus ||
          order.workflow?.currentStatus ||
          workflow?.currentStatus ||
          order.status,
        installationScheduleStatus: installationScheduleGroup?.status,
        isAllocated: workflow?.isTechnicianAssigned,
        workflow,
        allowedActions: workflow?.allowedActions || {},
        visitType: isSiteVisit ? "SITE_VISIT" : "SERVICE",
        scheduleGroupKey:
          scheduleGroup?.key || (isSiteVisit ? "SITE_VISIT" : "DELIVERY"),
        scheduledDate,
        installationScheduledDate,
        installationScheduledStart,
        installationTimeSlot: installationTimeSlotLabel,
        scheduledStart:
          scheduledDate && startMinutes !== null
            ? toIstInstant(startMinutes)
            : null,
        scheduledEnd:
          scheduledDate && endMinutes !== null
            ? toIstInstant(endMinutes)
            : null,
        scheduledHour:
          startMinutes !== null ? Math.floor(startMinutes / 60) % 24 : null,
        timeSlot: slotString,
        // Keep the order workflow status. Previously every assigned technician
        // forced the calendar status to ASSIGNED, hiding IN_PROGRESS filtering
        // and preventing the in-progress color from being rendered.
        status: visitStatus,
        notes: order.notes,
        address: order.addressId,
      };
    })
    .filter((visit) => visit.scheduledDate);

  const filteredItems = items.filter((visit) => {
    if (params?.date && visit.scheduledDate !== params.date) return false;
    if (params?.status && visit.status !== params.status) return false;
    if (
      params?.workflowGroup &&
      visit.workflow?.workflowGroup !== params.workflowGroup
    )
      return false;
    if (params?.visitType && visit.visitType !== params.visitType) return false;
    if (params?.technician) {
      const technicianId = visit.technician?._id || visit.technician;
      if (
        params.technician === "UNASSIGNED"
          ? technicianId
          : String(technicianId) !== String(params.technician)
      ) {
        return false;
      }
    }
    return true;
  });
  return {
    items: filteredItems,
    data: filteredItems,
    count: filteredItems.length,
  };
};
export const listMyVisits = (params) => listVisits(params);
export const allocateVisit = (id, payload) =>
  post("/technician-allocations", {
    ...payload,
    serviceTransactionId: id,
    allocatedDate: new Date().toISOString(),
  });
export const reassignVisit = (id, payload) =>
  put(`/technician-allocations/${id}`, payload);
const updateVisitWorkflow = (
  id,
  { scheduleGroupKey, visitType, ...payload } = {},
) =>
  updateOrderFulfillmentGroup(
    id,
    scheduleGroupKey,
    payload,
    visitType === "SITE_VISIT" ? "SITE_VISIT" : "DELIVERY",
  );
export const startVisit = (id, payload = {}) =>
  updateVisitWorkflow(id, payload);
export const completeVisit = (id, payload = {}) =>
  updateVisitWorkflow(id, payload);
export const cancelVisit = (id, payload = {}) =>
  updateVisitWorkflow(id, payload);
