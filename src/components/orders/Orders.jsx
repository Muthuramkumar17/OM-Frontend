/**
 * @file Orders.jsx
 * @description Order list with backend-defined order status,
 *   Scheduled Time & Date, multi-product dropdown popover, theme.palette styling,
 *   and a unified centered Order Tracking modal.
 */
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader } from "../common/Loader.jsx";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Fade from "@mui/material/Fade";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";

import AccessTimeOutlined from "@mui/icons-material/AccessTimeOutlined";
import AddCircleOutline from "@mui/icons-material/AddCircleOutline";
import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import CancelOutlined from "@mui/icons-material/CancelOutlined";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";
import Close from "@mui/icons-material/Close";
import FilterAltOff from "@mui/icons-material/FilterAltOff";
import HourglassEmptyOutlined from "@mui/icons-material/HourglassEmptyOutlined";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import ListAltOutlined from "@mui/icons-material/ListAltOutlined";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import RefreshOutlined from "@mui/icons-material/RefreshOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import TuneOutlined from "@mui/icons-material/TuneOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import WarningAmberOutlined from "@mui/icons-material/WarningAmberOutlined";

import { COMMON, CONFIRM, ORDERS } from "../../constants/Content.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { ROUTES } from "../../constants/routes.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePermission } from "../../hooks/usePermission.js";
import {
  cancelOrder,
  listOrders,
  listOrderStatuses,
} from "../../services/api.js";
import { ErrorBanner, PageStack } from "../../theme/styles/common.styles.js";
import { formatCurrency, formatTextField, todayIstDate } from "../../utils/format.js";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import EmptyState from "../common/EmptyState.jsx";

const OrderDetailsDrawer = lazy(() => import("./OrderDetailsDrawer.jsx"));
import {
  formatShortDate,
  formatSlotTimeLabel,
  formatVariantLabel,
  getProductVisual,
  handleProductImageError,
  getStatusThemeMeta,
  refId,
} from "./orderTrackingConfig.js";

const VIEW_TABS = [
  { id: "ALL", label: "All Orders", Icon: ListAltOutlined, workflowGroup: null },
  { id: "PENDING", label: "Pending", Icon: HourglassEmptyOutlined, workflowGroup: "PENDING" },
  { id: "IN_PROGRESS", label: "In Progress", Icon: LocalShippingOutlined, workflowGroup: "IN_PROGRESS" },
  { id: "COMPLETED", label: "Completed", Icon: CheckCircleOutline, workflowGroup: "COMPLETED" },
  { id: "CANCELLED", label: "Cancelled", Icon: CancelOutlined, workflowGroup: "CANCELLED" },
];

const DATE_PRESETS = [
  { id: "ALL", label: "All Dates" },
  { id: "TODAY", label: "Today" },
  { id: "7D", label: "This Week" },
  { id: "30D", label: "This Month" },
];

const getDisplayedOrderTotal = (order) => {
  const total = Number(order?.totalAmount || 0);
  const draftDiscount = String(order?.status || "").toUpperCase() === "DRAFT"
    ? Number(order?.discountAmount || 0)
    : 0;
  return Math.max(0, total - draftDiscount);
};

const hasSiteVisitQuotation = (order) => {
  const quotedAmount = Number(
    order?.siteVisitReport?.quotedAmount ??
      order?.workflow?.siteVisitQuote?.quotedAmount ??
      0,
  );
  return Number.isFinite(quotedAmount) && quotedAmount > 0;
};

const getVisitScheduledStatusCode = (orderStatuses) =>
  orderStatuses.find((status) =>
    /visit.*scheduled|scheduled.*visit/i.test(`${status.code || ""} ${status.label || ""}`),
  )?.code || "VISIT_SCHEDULED";

/** Retryable error strip. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

/** Displays the backend-defined current status as wording rather than a stepper. */
const OrderStatusCell = ({ order, orderStatuses = [] }) => {
  const theme = useTheme();
  const persistedStatus = String(order?.status || "").toUpperCase();
  const refundDisplayStatus = order?.paymentDisplayStatus || "";
  const rawStatus = ["CANCELLED", "CANCELED"].includes(persistedStatus)
    ? refundDisplayStatus === "REFUND PENDING" ? "REFUND_PENDING" : refundDisplayStatus === "REFUNDED" ? "REFUND_COMPLETED" : "CANCELLED"
    : order?.workflow?.displayStatus?.code || order?.workflow?.currentStatus;
  const isSiteVisit = order?.requiresSiteVisit || order?.workflow?.flow === "SITE_VISIT";
  const status = isSiteVisit && !hasSiteVisitQuotation(order) && /quote/i.test(String(rawStatus || ""))
    ? getVisitScheduledStatusCode(orderStatuses)
    : rawStatus;
  const statusMeta = getStatusThemeMeta(theme, status, orderStatuses);
  const StatusIcon = statusMeta.Icon;
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="nowrap" useFlexGap sx={{ minHeight: 24, width: "fit-content", maxWidth: "100%" }}>
      <StatusIcon sx={{ fontSize: 17, color: statusMeta.color, flexShrink: 0, display: "block" }} />
      <Chip
        label={statusMeta.label}
        size="small"
        sx={{
          height: 24,
          bgcolor: statusMeta.bg,
          color: statusMeta.color,
          border: `1px solid ${statusMeta.border}`,
          fontWeight: 700,
        }}
      />
    </Stack>
  );
};

/** Order list with status wording, multi-product dropdown, and centered Order Tracking modal. */
export const Orders = ({ onNavigateNew }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const customerFilterId = searchParams.get("customerId") || "";
  const { canRead: canReadPermission, canCreate, canUpdate } = usePermission();
  const canWrite = canUpdate(PERMISSION_MODULE.ORDERS);
  const canCreateOrder = canCreate(PERMISSION_MODULE.ORDERS);
  const canReadInvoices = canReadPermission(PERMISSION_MODULE.INVOICES);
  const canWriteInvoices = canCreate(PERMISSION_MODULE.INVOICES);
  const canReadPayments = canReadPermission(PERMISSION_MODULE.PAYMENTS);
  const canCreatePayments = canCreate(PERMISSION_MODULE.PAYMENTS);
  const canUpdatePayments = canUpdate(PERMISSION_MODULE.PAYMENTS);
  const canReadRefunds = canReadPermission(PERMISSION_MODULE.REFUNDS);
  const canUpdateRefunds = canUpdate(PERMISSION_MODULE.REFUNDS);
  const { notify } = useNotifier();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [orderStatuses, setOrderStatuses] = useState([]);
  const [orderStatusLoadError, setOrderStatusLoadError] = useState("");

  useEffect(() => {
    listOrderStatuses()
      .then((res) => {
        const statuses = res.data || [];
        setOrderStatuses(statuses);
        setOrderStatusLoadError(statuses.length ? "" : "No order statuses are configured in the backend.");
      })
      .catch((error) => {
        setOrderStatuses([]);
        setOrderStatusLoadError(error.message || "Unable to load order statuses.");
      });
  }, []);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [datePreset, setDatePreset] = useState("ALL");
  const [productFilters, setProductFilters] = useState([]);

  const [statusMenuAnchor, setStatusMenuAnchor] = useState(null);
  const [dateMenuAnchor, setDateMenuAnchor] = useState(null);
  const [filterMenuAnchor, setFilterMenuAnchor] = useState(null);
  const [productPopoverState, setProductPopoverState] = useState({ anchor: null, row: null });

  const [lookups, setLookups] = useState({
    customers: {},
    products: {},
    variants: {},
    attributes: {},
    attributeValues: {},
    timeSlots: {},
    addresses: {},
  });

  const [trackingOrder, setTrackingOrder] = useState(null);
  const [cancelRow, setCancelRow] = useState(null);
  const [reason, setReason] = useState("");
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const cancelSubmissionLockRef = useRef(false);

  const debounced = useDebounce(search, 220);

  const { data, isLoading, error, reload } = useApi(
    () => listOrders({ limit: 500, view: "list", customerId: customerFilterId || undefined }),
    [customerFilterId]
  );

  // The list read model already returns the customer, product, variant, and slot
  // projections required by this screen. Build local fallback maps from that
  // response instead of issuing seven additional collection-wide requests.
  useEffect(() => {
    const toMap = (arr = []) => Object.fromEntries(
      arr.filter((item) => item?._id).map((item) => [String(item._id), item]),
    );
    const rows = Array.isArray(data) ? data : [];
    const customers = rows.map((row) => row.customerId).filter((item) => item && typeof item === "object");
    const products = rows.flatMap((row) => (row.items || []).map((item) => item.productId)).filter((item) => item && typeof item === "object");
    const variants = rows.flatMap((row) => (row.items || []).map((item) => item.variantId)).filter((item) => item && typeof item === "object");
    const timeSlots = rows.flatMap((row) => [row.preferredTimeSlotId, row.siteVisitTimeSlotId, row.installationTimeSlotId]).filter((item) => item && typeof item === "object");
    const addresses = rows.map((row) => row.addressId).filter((item) => item && typeof item === "object");
    const attributes = variants.flatMap((variant) => variant.variantCombination || []).map((entry) => entry.attributeId).filter((item) => item && typeof item === "object");
    const attributeValues = variants.flatMap((variant) => variant.variantCombination || []).map((entry) => entry.valueId).filter((item) => item && typeof item === "object");
    setLookups({ customers: toMap(customers), products: toMap(products), variants: toMap(variants), attributes: toMap(attributes), attributeValues: toMap(attributeValues), timeSlots: toMap(timeSlots), addresses: toMap(addresses) });
  }, [data]);

  // Normalize rows with resolved customer, multi-product items, and scheduled date/time
  const normalizedOrders = useMemo(() => {
    const { customers, products, variants, timeSlots } = lookups;

    return (data || []).map((row) => {
      const custRaw = row.customer || row.customerId;
      const resolvedCustomer =
        custRaw && typeof custRaw === "object" && custRaw.fullName
          ? custRaw
          : customers[refId(custRaw)] || null;

      const rawItems = Array.isArray(row.items) && row.items.length > 0
        ? row.items
        : row.product || row.productId
          ? [{ productId: row.product || row.productId, variantId: row.variant, quantity: row.quantity || 1, unitPrice: row.unitPrice, totalAmount: row.totalAmount }]
          : [];

      const resolvedItems = rawItems.map((item, idx) => {
        const pRaw = item.productId;
        const prod =
          pRaw && typeof pRaw === "object" && (pRaw.productName || pRaw.name)
            ? pRaw
            : products[refId(pRaw)] || null;

        const vRaw = item.variantId;
        const variant =
          vRaw && typeof vRaw === "object" && (vRaw.variantCombination || vRaw.variantName || vRaw.name)
            ? vRaw
            : variants[refId(vRaw)] || null;

        const productName =
          prod?.productName ||
          prod?.name ||
          (row.requiresSiteVisit ? "Site Visit Product" : "Product Order");

        return {
          id: item._id || `${row._id}-item-${idx}`,
          productName,
          productCode: prod?.productCode || "",
          imageUrl: prod?.imageUrl || null,
          variantLabel: formatVariantLabel(variant, lookups.attributes, lookups.attributeValues),
          quantity: Number(item.quantity || 1),
          unitPrice: Number(item.unitPrice ?? 0),
          totalAmount: Number(item.totalAmount ?? item.unitPrice ?? 0),
          pricePending: Boolean(item.pricePending),
        };
      });

      const primaryItem = resolvedItems[0] || {
        productName: row.requiresSiteVisit ? "Site Visit Product" : "Product Order",
        quantity: 1,
      };
      const totalQty = resolvedItems.reduce((sum, item) => sum + item.quantity, 0) || Number(row.quantity || 1);

      const scheduledDate =
        row.installationDate ||
        row.preferredDeliveryDate ||
        row.siteVisitDate ||
        row.fulfillmentGroups?.[0]?.date ||
        row.createdAt;

      const isSiteVisit = row.requiresSiteVisit || row.workflow?.flow === "SITE_VISIT";
      const scheduleGroup =
        row.fulfillmentGroups?.find((group) => group.type === (isSiteVisit ? "SITE_VISIT" : "DELIVERY")) ||
        row.fulfillmentGroups?.[0];

      const slotRaw =
        row.preferredTimeSlotId ||
        row.siteVisitTimeSlotId ||
        row.fulfillmentGroups?.[0]?.timeSlotId;
      const resolvedSlot =
        slotRaw && typeof slotRaw === "object" && (slotRaw.name || slotRaw.startTime)
          ? slotRaw
          : timeSlots[refId(slotRaw)] || null;
      const scheduledTime = formatSlotTimeLabel({
        startTime: isSiteVisit
          ? row.siteVisitStartTime || scheduleGroup?.startTime
          : row.installationStartTime || row.preferredStartTime || scheduleGroup?.startTime,
        endTime: isSiteVisit
          ? row.siteVisitEndTime || scheduleGroup?.endTime
          : row.installationEndTime || row.preferredEndTime || scheduleGroup?.endTime,
      }) || formatSlotTimeLabel(resolvedSlot);

      const persistedStatus = String(row.status || "").toUpperCase();
      const refundDisplayStatus = row.paymentDisplayStatus || "";
      const rawStatus = ["CANCELLED", "CANCELED"].includes(persistedStatus)
        ? refundDisplayStatus === "REFUND PENDING" ? "REFUND_PENDING" : refundDisplayStatus === "REFUNDED" ? "REFUND_COMPLETED" : "CANCELLED"
        : row.workflow?.displayStatus?.code || row.workflow?.currentStatus || "";
      const displayStatus = row.requiresSiteVisit && !hasSiteVisitQuotation(row) && /quote/i.test(String(rawStatus))
        ? getVisitScheduledStatusCode(orderStatuses)
        : rawStatus;
      const isDelayed =
        scheduledDate &&
        !row.workflow?.isTerminal &&
        new Date(scheduledDate).getTime() < Date.now() - 24 * 60 * 60 * 1000;

      return {
        ...row,
        _resolvedCustomer: resolvedCustomer,
        _resolvedItems: resolvedItems,
        _productName: primaryItem.productName,
        _totalQty: totalQty,
        _scheduledDate: scheduledDate,
        _scheduledTime: scheduledTime,
        _status: displayStatus,
        _workflowGroup: row.workflow?.workflowGroup || "",
        _isDelayed: Boolean(isDelayed),
      };
    });
  }, [data, lookups, orderStatuses]);

  const tabCounts = useMemo(() => {
    const counts = { ALL: normalizedOrders.length };
    VIEW_TABS.slice(1).forEach((tab) => {
      counts[tab.id] = normalizedOrders.filter((row) => row._workflowGroup === tab.workflowGroup).length;
    });
    return counts;
  }, [normalizedOrders]);

  const productOptions = useMemo(() => {
    const names = new Set();
    normalizedOrders.forEach((row) => {
      row._resolvedItems.forEach((item) => {
        if (item.productName) names.add(item.productName);
      });
    });
    return Array.from(names).sort();
  }, [normalizedOrders]);

  const filteredOrders = useMemo(() => {
    const currentTab = VIEW_TABS.find((t) => t.id === activeTab);
    const term = debounced.trim().toLowerCase();
    const todayStr = todayIstDate();
    const nowMs = Date.now();

    return normalizedOrders.filter((row) => {
      if (customerFilterId && refId(row.customerId || row.customer?._id || row.customer) !== customerFilterId) {
        return false;
      }
      if (currentTab?.workflowGroup && row._workflowGroup !== currentTab.workflowGroup) return false;
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(row._status)) return false;
      if (
        productFilters.length > 0 &&
        !productFilters.every((product) =>
          row._resolvedItems.some((item) => item.productName === product)
        )
      ) {
        return false;
      }

      if (datePreset !== "ALL") {
        const refDate = row._scheduledDate || row.createdAt;
        if (!refDate) return false;
        const d = new Date(refDate);
        if (datePreset === "TODAY") {
          const ist = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
          if (ist !== todayStr) return false;
        } else if (datePreset === "7D") {
          if (nowMs - d.getTime() > 7 * 86400000) return false;
        } else if (datePreset === "30D") {
          if (nowMs - d.getTime() > 30 * 86400000) return false;
        }
      }

      if (term) {
        const itemNames = row._resolvedItems.map((i) => i.productName).join(" ");
        const haystack = [
          row.orderNumber,
          row._resolvedCustomer?.fullName,
          row._resolvedCustomer?.mobile,
          itemNames,
          row._status,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }

      return true;
    });
  }, [normalizedOrders, customerFilterId, activeTab, selectedStatuses, productFilters, datePreset, debounced]);

  useEffect(() => {
    setPage(1);
  }, [debounced, activeTab, selectedStatuses, datePreset, productFilters, customerFilterId]);

  const paginatedOrders = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredOrders.slice(start, start + limit);
  }, [filteredOrders, page, limit]);

  const hasActiveFilters =
    Boolean(search) ||
    activeTab !== "ALL" ||
    selectedStatuses.length > 0 ||
    datePreset !== "ALL" ||
    productFilters.length > 0 ||
    Boolean(customerFilterId);

  const handleResetFilters = () => {
    setSearch("");
    setActiveTab("ALL");
    setSelectedStatuses([]);
    setDatePreset("ALL");
    setProductFilters([]);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("customerId");
    setSearchParams(nextParams);
  };

  const handleRemoveCustomerFilter = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("customerId");
    setSearchParams(nextParams);
  };

  const toggleStatusCheckbox = (code) => {
    setSelectedStatuses((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    );
  };

  const handleCancel = async () => {
    if (!cancelRow || cancelSubmissionLockRef.current) return;
    cancelSubmissionLockRef.current = true;
    setCancellingOrder(true);
    try {
      await cancelOrder(cancelRow._id, {
        cancelReason: reason,
        status: cancelRow.workflow.allowedActions.cancelStatus,
        expectedVersion: cancelRow.workflow.version,
      });
      notify({ severity: "success", message: COMMON.SUCCESS });
      setCancelRow(null);
      setReason("");
      setTrackingOrder(null);
      reload();
    } catch (err) {
      notify({ severity: "error", message: err.message });
    } finally {
      cancelSubmissionLockRef.current = false;
      setCancellingOrder(false);
    }
  };

  const popoverItems = productPopoverState.row?._resolvedItems || [];

  return (
    <PageStack>
      {/* Top Header Bar */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="h2">
                {ORDERS.TITLE}
              </Typography>
              {customerFilterId ? (
                <Chip
                  label={`Customer: ${lookups.customers[customerFilterId]?.fullName || customerFilterId}`}
                  size="small"
                  color="primary"
                  variant="outlined"
                  onDelete={handleRemoveCustomerFilter}
                  deleteIcon={<Close />}
                />
              ) : null}
            </Stack>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          {canCreateOrder ? (
            <Button
              variant="contained"
              startIcon={<AddCircleOutline />}
              onClick={() => (onNavigateNew ? onNavigateNew() : navigate(ROUTES.ORDER_NEW))}
              sx={{
                borderRadius: "10px",
                px: 2.25,
                py: 0.9,
                fontWeight: 700,
                textTransform: "none",
                background: theme.palette.gradients?.brand || theme.palette.primary.main,
                boxShadow: `0 4px 14px ${alpha(theme.palette.primary.main, 0.28)}`,
                transition: "transform 160ms ease, box-shadow 160ms ease",
                "&:hover": {
                  transform: "translateY(-1px)",
                  boxShadow: `0 8px 20px ${alpha(theme.palette.primary.main, 0.36)}`,
                },
              }}
            >
              {ORDERS.NEW}
            </Button>
          ) : null}
        </Stack>
      </Box>

      {/* View Tabs Strip */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1.5,
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Stack direction="row" spacing={0.5} sx={{ overflowX: "auto" }}>
          {VIEW_TABS.map((tab) => {
            const TabIcon = tab.Icon;
            const isActive = activeTab === tab.id;
            return (
              <Box
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.85,
                  px: 1.5,
                  py: 1.15,
                  cursor: "pointer",
                  position: "relative",
                  color: isActive ? "primary.dark" : "text.secondary",
                  fontWeight: isActive ? 750 : 600,
                  fontSize: "0.84rem",
                  whiteSpace: "nowrap",
                  transition: "color 180ms ease, background-color 180ms ease",
                  borderRadius: "8px 8px 0 0",
                  "&:hover": {
                    color: "primary.main",
                    bgcolor: alpha(theme.palette.primary.main, 0.05),
                  },
                  "&::after": {
                    content: '""',
                    position: "absolute",
                    left: 8,
                    right: 8,
                    bottom: 0,
                    height: 2.5,
                    borderRadius: "99px",
                    bgcolor: "primary.main",
                    transform: isActive ? "scaleX(1)" : "scaleX(0)",
                    transition: "transform 220ms cubic-bezier(0.4, 0, 0.2, 1)",
                  },
                }}
              >
                <TabIcon sx={{ fontSize: 17, color: isActive ? "primary.main" : "inherit" }} />
                <span>{tab.label}</span>
                <Box
                  component="span"
                  sx={{
                    px: 0.75,
                    py: 0.1,
                    borderRadius: "99px",
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    bgcolor: isActive
                      ? alpha(theme.palette.primary.main, 0.14)
                      : alpha(theme.palette.text.secondary, 0.1),
                    color: isActive ? "primary.main" : "text.secondary",
                  }}
                >
                  {tabCounts[tab.id] || 0}
                </Box>
              </Box>
            );
          })}
        </Stack>
      </Box>

      {/* Filter Toolbar (All Theme Colors) */}
      <Stack direction="row" spacing={1.25} flexWrap="wrap" alignItems="center" useFlexGap>
        <TextField
          size="small"
          placeholder="Search order, customer, product..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{
            flex: "1 1 230px",
            maxWidth: { sm: 290 },
            "& .MuiOutlinedInput-root": {
              borderRadius: "10px",
              bgcolor: "background.paper",
              fontSize: "0.85rem",
            },
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchOutlined sx={{ fontSize: 18, color: "primary.main" }} />
              </InputAdornment>
            ),
            endAdornment: search ? (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setSearch("")} aria-label="Clear search">
                  <Close sx={{ fontSize: 15 }} />
                </IconButton>
              </InputAdornment>
            ) : null,
          }}
        />

        {/* Date Filter Pill using Theme Primary Accent */}
        <Button
          size="small"
          variant={datePreset !== "ALL" ? "contained" : "outlined"}
          startIcon={<CalendarTodayOutlined sx={{ fontSize: 15 }} />}
          endIcon={
            <KeyboardArrowDown
              sx={{
                fontSize: 17,
                transform: Boolean(dateMenuAnchor) ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 180ms ease",
              }}
            />
          }
          onClick={(e) => setDateMenuAnchor(e.currentTarget)}
          sx={{
            borderRadius: "10px",
            px: 1.75,
            py: 0.85,
            textTransform: "none",
            fontWeight: 700,
            fontSize: "0.82rem",
            ...(datePreset === "ALL"
              ? {
                  bgcolor: alpha(theme.palette.primary.main, 0.1),
                  color: "primary.dark",
                  borderColor: alpha(theme.palette.primary.main, 0.35),
                  "&:hover": {
                    bgcolor: alpha(theme.palette.primary.main, 0.18),
                    borderColor: "primary.main",
                  },
                }
              : {}),
          }}
        >
          {DATE_PRESETS.find((d) => d.id === datePreset)?.label}
        </Button>

        {/* Status Multi-Select Checkbox Trigger */}
        <Button
          size="small"
          variant="outlined"
          endIcon={
            <KeyboardArrowDown
              sx={{
                fontSize: 17,
                transform: Boolean(statusMenuAnchor) ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 180ms ease",
              }}
            />
          }
          onClick={(e) => setStatusMenuAnchor(e.currentTarget)}
          sx={{
            borderRadius: "10px",
            px: 1.75,
            py: 0.85,
            textTransform: "none",
            fontWeight: 650,
            fontSize: "0.82rem",
            bgcolor: "background.paper",
            color: selectedStatuses.length ? "primary.main" : "text.primary",
            borderColor: selectedStatuses.length ? "primary.main" : theme.palette.divider,
          }}
        >
          {selectedStatuses.length === 0
            ? "All Statuses"
            : `${selectedStatuses.length} Status Selected`}
        </Button>

        <Stack direction="row" spacing={0.75} alignItems="center" flexShrink={0}>
          {customerFilterId ? (
            <Button
              size="small"
              startIcon={<FilterAltOff fontSize="small" />}
              onClick={handleRemoveCustomerFilter}
              sx={{ textTransform: "none", fontWeight: 700, color: "primary.main", whiteSpace: "nowrap" }}
            >
              Remove Filter
            </Button>
          ) : null}
          {/* Product Filter Trigger */}
          <Button
            size="small"
            variant="outlined"
            startIcon={<TuneOutlined sx={{ fontSize: 16, color: "primary.main" }} />}
            endIcon={
              <KeyboardArrowDown
                sx={{
                  fontSize: 17,
                  transform: Boolean(filterMenuAnchor) ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 180ms ease",
                }}
              />
            }
            onClick={(e) => setFilterMenuAnchor(e.currentTarget)}
            sx={{
              borderRadius: "10px",
              px: 1.75,
              py: 0.85,
              textTransform: "none",
              fontWeight: 650,
              fontSize: "0.82rem",
              bgcolor: "background.paper",
              color: productFilters.length ? "primary.main" : "text.primary",
              borderColor: productFilters.length ? "primary.main" : theme.palette.divider,
              whiteSpace: "nowrap",
            }}
          >
            {!productFilters.length
              ? "Product Filter"
              : productFilters.length === 1
                ? productFilters[0]
                : `${productFilters.length} Products`}
          </Button>
          <Fade in={hasActiveFilters} mountOnEnter unmountOnExit>
            <Button
              size="small"
              startIcon={<FilterAltOff fontSize="small" />}
              onClick={handleResetFilters}
              sx={{
                textTransform: "none",
                fontWeight: 700,
                color: "primary.main",
                whiteSpace: "nowrap",
              }}
            >
              Clear filters
            </Button>
          </Fade>
          <Tooltip title="Refresh orders">
            <IconButton
              onClick={reload}
              size="small"
              aria-label="Refresh orders"
              sx={{
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: "9px",
                transition: "transform 220ms ease",
                "&:hover": { transform: "rotate(90deg)", color: "primary.main" },
              }}
            >
              <RefreshOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      {/* Date Preset Menu */}
      <Menu
        anchorEl={dateMenuAnchor}
        open={Boolean(dateMenuAnchor)}
        onClose={() => setDateMenuAnchor(null)}
        TransitionComponent={Fade}
      >
        {DATE_PRESETS.map((preset) => (
          <MenuItem
            key={preset.id}
            selected={datePreset === preset.id}
            onClick={() => {
              setDatePreset(preset.id);
              setDateMenuAnchor(null);
            }}
          >
            {preset.label}
          </MenuItem>
        ))}
      </Menu>

      {/* Multi-Select Status Checkbox Popover */}
      <Popover
        open={Boolean(statusMenuAnchor)}
        anchorEl={statusMenuAnchor}
        onClose={() => setStatusMenuAnchor(null)}
        TransitionComponent={Fade}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        PaperProps={{
          sx: {
            mt: 0.75,
            width: 245,
            borderRadius: "12px",
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: theme.palette.shadows?.card || "0 12px 32px rgba(0,0,0,0.12)",
            p: 0.75,
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 1.25, py: 0.75 }}>
          <Typography variant="caption" sx={{ fontWeight: 750, color: "text.secondary" }}>
            Filter by Status
          </Typography>
          {selectedStatuses.length > 0 ? (
            <Typography
              variant="caption"
              onClick={() => setSelectedStatuses([])}
              sx={{ fontWeight: 700, color: "primary.main", cursor: "pointer" }}
            >
              Clear
            </Typography>
          ) : null}
        </Stack>
        <Divider sx={{ mb: 0.5 }} />
        {orderStatuses.map((statusObj) => {
          const code = statusObj.code;
          const meta = getStatusThemeMeta(theme, code, [statusObj]);
          const StatusIcon = meta.Icon;
          const checked = selectedStatuses.includes(code);
          return (
            <MenuItem
              key={code}
              dense
              onClick={() => toggleStatusCheckbox(code)}
              sx={{
                borderRadius: "8px",
                px: 1,
                py: 0.6,
                gap: 1,
                "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.06) },
              }}
            >
              <Checkbox size="small" checked={checked} sx={{ p: 0.25 }} />
              <StatusIcon sx={{ fontSize: 17, color: meta.color }} />
              <Typography variant="body2" sx={{ fontWeight: checked ? 700 : 500 }}>
                {meta.label}
              </Typography>
            </MenuItem>
          );
        })}
      </Popover>

      {/* Product Filter Menu */}
      <Menu
        anchorEl={filterMenuAnchor}
        open={Boolean(filterMenuAnchor)}
        onClose={() => setFilterMenuAnchor(null)}
        TransitionComponent={Fade}
      >
        <MenuItem
          selected={!productFilters.length}
          onClick={() => setProductFilters([])}
        >
          <Checkbox size="small" checked={!productFilters.length} sx={{ p: 0.25, mr: 0.75 }} />
          All Products
        </MenuItem>
        {productOptions.map((name) => (
          <MenuItem
            key={name}
            selected={productFilters.includes(name)}
            disabled={
              productFilters.some((product) => product.toLowerCase().includes("mosquito net")) &&
              !name.toLowerCase().includes("mosquito net")
            }
            onClick={() => {
              const isMosquitoNet = name.toLowerCase().includes("mosquito net");
              if (isMosquitoNet) {
                setProductFilters((current) => current.includes(name) ? [] : [name]);
                return;
              }
              setProductFilters((current) => current.includes(name)
                ? current.filter((product) => product !== name)
                : [...current, name]);
            }}
          >
            <Checkbox size="small" checked={productFilters.includes(name)} sx={{ p: 0.25, mr: 0.75 }} />
            {name}
          </MenuItem>
        ))}
      </Menu>

      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}
      {orderStatusLoadError ? <Alert severity="error">{orderStatusLoadError}</Alert> : null}
      {!isLoading && !error && filteredOrders.length === 0 ? (
        <EmptyState message={ORDERS.EMPTY} />
      ) : null}

      {/* Desktop Orders Table: Order ID | Customer Name | Status | Scheduled Time & Date | Product (Dropdown) | Amount | Action */}
      {isLoading || filteredOrders.length > 0 ? (
        <Fade in timeout={0}>
          <Box>
            <Paper
              elevation={0}
              sx={{
                display: { xs: "none", md: "block" },
                borderRadius: "14px",
                border: `1px solid ${theme.palette.divider}`,
                overflow: "hidden",
                bgcolor: "background.paper",
              }}
            >
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table
                  sx={{
                    width: "100%",
                    minWidth: canReadPayments ? 960 : 840,
                    tableLayout: "fixed",
                    "& th, & td": {
                      px: 2.5,
                      verticalAlign: "middle",
                      whiteSpace: "nowrap",
                    },
                  }}
                >
                  <colgroup>
                    {canReadPayments ? (
                      <>
                        <col style={{ width: "9%" }} />
                        <col style={{ width: "16%" }} />
                        <col style={{ width: "15%" }} />
                        <col style={{ width: "22%" }} />
                        <col style={{ width: "23%" }} />
                        <col style={{ width: "8%" }} />
                        <col style={{ width: "7%" }} />
                      </>
                    ) : (
                      <>
                        <col style={{ width: "10%" }} />
                        <col style={{ width: "18%" }} />
                        <col style={{ width: "16%" }} />
                        <col style={{ width: "24%" }} />
                        <col style={{ width: "24%" }} />
                        <col style={{ width: "8%" }} />
                      </>
                    )}
                  </colgroup>
                  <TableHead>
                    <TableRow
                      sx={{
                        bgcolor: theme.palette.surface?.subtle || "background.default",
                        "& th": {
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          color: "text.secondary",
                          py: 1.5,
                          borderBottom: `1px solid ${theme.palette.divider}`,
                          whiteSpace: "nowrap",
                        },
                      }}
                    >
                      <TableCell>Order ID</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Scheduled Time &amp; Date</TableCell>
                      <TableCell>Product</TableCell>
                      {canReadPayments ? <TableCell align="right">Amount</TableCell> : null}
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={canReadPayments ? 7 : 6}>
                          <Loader fullScreen={false} minHeight={160} />
                        </TableCell>
                      </TableRow>
                    ) : paginatedOrders.map((row) => {
                      const visual = getProductVisual(row._productName, theme, row._resolvedItems[0]?.imageUrl);
                      const ProductIcon = visual.Icon;
                      const customerName = row._resolvedCustomer?.fullName || "Customer";
                      const customerMobile = row._resolvedCustomer?.mobile || "";
                      const itemCount = row._resolvedItems.length;
                      const rowStatusDefinition = orderStatuses.find((status) => status.code === row._status);
                      const isSiteVisitScheduledStatus = Boolean(
                        row.requiresSiteVisit &&
                        rowStatusDefinition?.trackingSteps?.some(
                          (step) => step.flow === "SITE_VISIT" && step.sequence === 1,
                        ),
                      );
                      const isProductMenuOpen =
                        Boolean(productPopoverState.anchor) &&
                        productPopoverState.row?._id === row._id;
                      const isPricePending =
                        row.items?.some((i) => i.pricePending) && !row.totalAmount;

                      return (
                        <TableRow
                          key={row._id}
                          hover
                          onClick={() => setTrackingOrder(row)}
                          sx={{
                            cursor: "pointer",
                            transition: "background-color 160ms ease",
                            "&:hover": {
                              bgcolor: alpha(theme.palette.primary.main, 0.04),
                            },
                            "&:hover .order-id-text": {
                              color: "primary.main",
                            },
                            "& td": {
                              py: 1.25,
                              borderBottom: `1px solid ${theme.palette.divider}`,
                              fontSize: "0.84rem",
                              verticalAlign: "middle",
                            },
                          }}
                        >
                          {/* 1. Order ID */}
                          <TableCell>
                            <Typography
                              className="order-id-text"
                              variant="body2"
                              sx={{
                                fontWeight: 750,
                                color: "text.primary",
                                transition: "color 150ms ease",
                                fontVariantNumeric: "tabular-nums",
                              }}
                            >
                              {row.orderNumber || "—"}
                            </Typography>
                          </TableCell>

                          {/* 2. Customer */}
                          <TableCell>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: "text.primary" }} noWrap>
                                {customerName}
                              </Typography>
                              {customerMobile ? (
                                <Typography variant="caption" sx={{ color: "text.secondary", display: "block" }}>
                                  {customerMobile}
                                </Typography>
                              ) : null}
                            </Box>
                          </TableCell>

                          {/* 3. Current status wording */}
                          <TableCell sx={{ minWidth: 140, whiteSpace: "nowrap" }}>
                            <OrderStatusCell order={row} orderStatuses={orderStatuses} />
                          </TableCell>

                          {/* 4. Scheduled Time & Date */}
                          <TableCell sx={{ pr: { md: 3.5, lg: 4.5 } }}>
                            <Stack spacing={0.35} alignItems="flex-start">
                              <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                                <Typography
                                  variant="body2"
                                  sx={{ fontWeight: 700, color: "text.primary", whiteSpace: "nowrap" }}
                                >
                                  {formatShortDate(row._scheduledDate)}
                                </Typography>
                                {row._isDelayed ? (
                                  <Chip
                                    icon={<WarningAmberOutlined sx={{ fontSize: "13px !important" }} />}
                                    label="Due"
                                    size="small"
                                    sx={{
                                      height: 20,
                                      fontSize: "0.68rem",
                                      fontWeight: 750,
                                      bgcolor: theme.palette.statusTones?.PENDING?.bg || "#fef3c7",
                                      color: theme.palette.warning?.main || "#a66300",
                                      "& .MuiChip-label": { px: 0.7 },
                                    }}
                                  />
                                ) : isSiteVisitScheduledStatus ? (
                                  <Chip
                                    label="Site Visit"
                                    size="small"
                                    sx={{
                                      height: 20,
                                      fontSize: "0.68rem",
                                      fontWeight: 700,
                                      bgcolor: theme.palette.statusTones?.SITE_VISIT?.bg,
                                      color: theme.palette.statusTones?.SITE_VISIT?.color,
                                      "& .MuiChip-label": { px: 0.7 },
                                    }}
                                  />
                                ) : null}
                              </Stack>
                              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: "text.secondary" }}>
                                <AccessTimeOutlined sx={{ fontSize: 13.5, color: "primary.main" }} />
                                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                                  {row._scheduledTime || "Slot pending"}
                                </Typography>
                              </Stack>
                            </Stack>
                          </TableCell>

                          {/* 5. Product (Dropdown to inspect multi-product items) */}
                          <TableCell sx={{ pl: { md: 3.5, lg: 4.5 } }} onClick={(e) => e.stopPropagation()}>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={(e) =>
                                setProductPopoverState({ anchor: e.currentTarget, row })
                              }
                              endIcon={
                                <KeyboardArrowDown
                                  sx={{
                                    fontSize: 16,
                                    color: "text.secondary",
                                    transform: isProductMenuOpen ? "rotate(180deg)" : "rotate(0deg)",
                                    transition: "transform 180ms ease",
                                  }}
                                />
                              }
                              sx={{
                                textTransform: "none",
                                borderRadius: "10px",
                                maxWidth: "100%",
                                px: 1.1,
                                py: 0.55,
                                borderColor: isProductMenuOpen ? "primary.main" : theme.palette.divider,
                                bgcolor: isProductMenuOpen
                                  ? alpha(theme.palette.primary.main, 0.08)
                                  : "background.paper",
                                color: "text.primary",
                                gap: 0.75,
                                "&:hover": {
                                  borderColor: "primary.main",
                                  bgcolor: alpha(theme.palette.primary.main, 0.05),
                                },
                              }}
                            >
                              <Box
                                sx={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: "6px",
                                  overflow: "hidden",
                                  bgcolor: visual.bg,
                                  display: "grid",
                                  placeItems: "center",
                                  flexShrink: 0,
                                }}
                              >
                                {visual.image ? (
                                  <Box
                                    component="img"
                                    src={visual.image}
                                    alt={row._productName}
                                    onError={(event) => handleProductImageError(event, visual.fallbackImage)}
                                    sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                                  />
                                ) : (
                                  <ProductIcon sx={{ fontSize: 14, color: visual.accent }} />
                                )}
                              </Box>
                              <Typography variant="caption" sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                                {row._productName}
                              </Typography>
                              <Chip
                                label={itemCount > 1 ? `+${itemCount - 1} · ×${row._totalQty}` : `×${row._totalQty}`}
                                size="small"
                                sx={{
                                  height: 19,
                                  fontSize: "0.68rem",
                                  fontWeight: 750,
                                  bgcolor: alpha(theme.palette.primary.main, 0.12),
                                  color: "primary.dark",
                                  "& .MuiChip-label": { px: 0.7 },
                                }}
                              />
                            </Button>
                          </TableCell>

                          {/* 6. Amount */}
                          {canReadPayments ? (
                            <TableCell align="right">
                              <Typography
                                variant="body2"
                                sx={{
                                  fontWeight: 750,
                                  fontVariantNumeric: "tabular-nums",
                                  color: isPricePending ? "text.secondary" : "primary.dark",
                                }}
                              >
                                {isPricePending ? "Pending Quote" : formatCurrency(getDisplayedOrderTotal(row))}
                              </Typography>
                            </TableCell>
                          ) : null}

                          {/* 7. Action */}
                          <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                            <Stack direction="row" spacing={0.25} justifyContent="flex-end">
                              <Tooltip title="Track order">
                                <IconButton
                                  size="small"
                                  onClick={() => setTrackingOrder(row)}
                                  sx={{
                                    transition: "transform 150ms ease, color 150ms ease",
                                    "&:hover": { color: "primary.main", transform: "scale(1.1)" },
                                  }}
                                >
                                  <VisibilityOutlined fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              {canWrite && row.workflow?.allowedActions?.canCancel ? (
                                <Tooltip title={ORDERS.CANCEL}>
                                  <IconButton
                                    size="small"
                                    aria-label={ORDERS.CANCEL}
                                    onClick={() => setCancelRow(row)}
                                    sx={{
                                      color: "error.main",
                                      transition: "transform 150ms ease, color 150ms ease",
                                      "&:hover": { color: "error.dark", transform: "scale(1.1)" },
                                    }}
                                  >
                                    <CancelOutlined fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              ) : null}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={filteredOrders.length}
                page={page - 1}
                rowsPerPage={limit}
                onPageChange={(_e, next) => setPage(next + 1)}
                onRowsPerPageChange={(event) => {
                  setLimit(Number(event.target.value));
                  setPage(1);
                }}
                rowsPerPageOptions={[10, 20, 50]}
              />
            </Paper>

            {/* Mobile Card List */}
            <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
              {isLoading ? <Loader fullScreen={false} /> : paginatedOrders.map((row) => (
                <Paper
                  key={row._id}
                  elevation={0}
                  onClick={() => setTrackingOrder(row)}
                  sx={{
                    p: 2,
                    borderRadius: "14px",
                    border: `1px solid ${theme.palette.divider}`,
                    cursor: "pointer",
                    transition: "border-color 180ms ease",
                    "&:hover": { borderColor: "primary.main" },
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.25 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                      {row.orderNumber} · {row._resolvedCustomer?.fullName || "Customer"}
                    </Typography>
                    {canReadPayments ? <Typography variant="subtitle2" fontWeight={800} color="primary.main">
                      {formatCurrency(getDisplayedOrderTotal(row))}
                    </Typography> : null}
                  </Stack>
                  <OrderStatusCell order={row} orderStatuses={orderStatuses} />
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mt: 1.25 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Typography variant="caption" color="text.secondary">
                      {formatShortDate(row._scheduledDate)} {row._scheduledTime ? `· ${row._scheduledTime}` : ""}
                    </Typography>
                    <Button
                      size="small"
                      endIcon={<KeyboardArrowDown fontSize="small" />}
                      onClick={(e) => setProductPopoverState({ anchor: e.currentTarget, row })}
                      sx={{ textTransform: "none", fontWeight: 700 }}
                    >
                      {row._resolvedItems.length > 1
                        ? `${row._resolvedItems.length} Products`
                        : `${row._productName} ×${row._totalQty}`}
                    </Button>
                  </Stack>
                </Paper>
              ))}
              <TablePagination
                component="div"
                count={filteredOrders.length}
                page={page - 1}
                rowsPerPage={limit}
                onPageChange={(_e, next) => setPage(next + 1)}
                onRowsPerPageChange={(event) => {
                  setLimit(Number(event.target.value));
                  setPage(1);
                }}
                rowsPerPageOptions={[10, 20, 50]}
              />
            </Stack>
          </Box>
        </Fade>
      ) : null}

      {/* Multi-Product Dropdown Popover */}
      <Popover
        open={Boolean(productPopoverState.anchor)}
        anchorEl={productPopoverState.anchor}
        onClose={() => setProductPopoverState({ anchor: null, row: null })}
        TransitionComponent={Fade}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        PaperProps={{
          sx: {
            mt: 0.75,
            width: { xs: 290, sm: 340 },
            borderRadius: "14px",
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: theme.palette.shadows?.card || "0 14px 36px rgba(0, 0, 0, 0.12)",
            p: 1.5,
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: "text.secondary" }}>
            Order Products ({popoverItems.length})
          </Typography>
          <Typography variant="caption" sx={{ fontWeight: 750, color: "primary.main" }}>
            #{productPopoverState.row?.orderNumber}
          </Typography>
        </Stack>
        <Divider sx={{ mb: 1 }} />
        <Stack spacing={1}>
          {popoverItems.map((item) => {
            const visual = getProductVisual(item.productName, theme, item.imageUrl);
            const IconComp = visual.Icon;
            return (
              <Stack
                key={item.id}
                direction="row"
                spacing={1.25}
                alignItems="center"
                justifyContent="space-between"
                sx={{
                  p: 1,
                  borderRadius: "10px",
                  bgcolor: theme.palette.surface?.subtle || "background.default",
                  border: `1px solid ${theme.palette.divider}`,
                  minWidth: 0,
                }}
              >
                <Stack
                  direction="row"
                  spacing={1.15}
                  alignItems="center"
                  sx={{ flex: 1, minWidth: 0, overflow: "hidden" }}
                >
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: "8px",
                      overflow: "hidden",
                      bgcolor: visual.bg,
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    {visual.image ? (
                      <Box
                        component="img"
                        src={visual.image}
                        alt={item.productName}
                        onError={(event) => handleProductImageError(event, visual.fallbackImage)}
                        sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <IconComp sx={{ fontSize: 18, color: visual.accent }} />
                    )}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
                    <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }} noWrap>
                      {item.productName}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: "text.secondary", display: "block" }}
                      noWrap
                    >
                      {item.variantLabel} · Qty {item.quantity}
                    </Typography>
                  </Box>
                </Stack>
                {canReadPayments ? (
                  <Typography
                    variant="body2"
                    sx={{
                      minWidth: 88,
                      flexShrink: 0,
                      fontWeight: 750,
                      color: "primary.dark",
                      fontVariantNumeric: "tabular-nums",
                      textAlign: "right",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.pricePending ? "Quote" : formatCurrency(item.totalAmount)}
                  </Typography>
                ) : null}
              </Stack>
            );
          })}
        </Stack>
        <Button
          fullWidth
          size="small"
          sx={{ mt: 1.25, borderRadius: "8px", textTransform: "none", fontWeight: 700 }}
          onClick={() => {
            const target = productPopoverState.row;
            setProductPopoverState({ anchor: null, row: null });
            if (target) setTrackingOrder(target);
          }}
        >
          Open Full Order Tracking
        </Button>
      </Popover>

      {/* Unified Centered Order Tracking Modal (Same design as Calendar Tracking) */}
      {Boolean(trackingOrder) && (
        <Suspense fallback={null}>
          <OrderDetailsDrawer
            order={trackingOrder}
            open={Boolean(trackingOrder)}
            onClose={() => setTrackingOrder(null)}
            refresh={reload}
            lookups={lookups}
            canWrite={canWrite}
            canReadInvoices={canReadInvoices}
            canWriteInvoices={canWriteInvoices}
            canReadPayments={canReadPayments}
            canCreatePayments={canCreatePayments}
            canUpdatePayments={canUpdatePayments}
            canReadRefunds={canReadRefunds}
            canUpdateRefunds={canUpdateRefunds}
            canReadTechnicians={canReadPermission(PERMISSION_MODULE.TECHNICIANS)}
            canReadAddresses={canReadPermission(PERMISSION_MODULE.CUSTOMER_ADDRESSES)}
            onCancelOrder={(orderObj) => setCancelRow(orderObj)}
          />
        </Suspense>
      )}

      <ConfirmDialog
        open={Boolean(cancelRow)}
        title={CONFIRM.CANCEL_TITLE}
        body={CONFIRM.CANCEL_BODY}
        onClose={() => setCancelRow(null)}
        onConfirm={handleCancel}
        confirmLabel={cancellingOrder ? "Cancelling..." : ORDERS.CANCEL}
        isBusy={cancellingOrder}
      >
        <TextField
          label={ORDERS.CANCEL_REASON}
          value={reason}
          onChange={(event) =>
            setReason(formatTextField("cancelReason", event.target.value))
          }
        />
      </ConfirmDialog>
    </PageStack>
  );
};

export default Orders;
