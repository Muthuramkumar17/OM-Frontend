/**
 * @file Dashboard.jsx
 * @description Operations Overview for Admin & Telecaller.
 *   Hero with live KPI tiles, today's orders, and the product catalog (Admin).
 *   Clicking a product starts a new order.
 */
import { Suspense, lazy, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Fade from "@mui/material/Fade";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";

import AddRounded from "@mui/icons-material/AddRounded";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import HourglassEmptyRounded from "@mui/icons-material/HourglassEmptyRounded";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import TaskAltRounded from "@mui/icons-material/TaskAltRounded";
import TodayRounded from "@mui/icons-material/TodayRounded";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";

import { COMMON, DASHBOARD } from "../../constants/Content.js";
import { Loader } from "../common/Loader.jsx";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { usePermission } from "../../hooks/usePermission.js";
import { useApi } from "../../hooks/useApi.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import {
  getDashboard,
  getOrder,
  listCustomers,
  listMaster,
  listTechnicians,
  resolveApiAssetUrl,
} from "../../services/api.js";
import { formatCurrency, formatDate, formatSlotTime } from "../../utils/format.js";
import { ErrorBanner, PageStack } from "../../theme/styles/common.styles.js";
import {
  formatVariantLabel,
  getProductVisual,
  handleProductImageError,
} from "../orders/orderTrackingConfig.js";
import EmptyState from "../common/EmptyState.jsx";
import StatusChip from "../common/StatusChip.jsx";
const OrderDetailsDrawer = lazy(() => import("../orders/OrderDetailsDrawer.jsx"));

/* ── helpers ─────────────────────────────────────────────────────────── */

const resolveProductImage = (imageUrl) => resolveApiAssetUrl(imageUrl);

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "C";

const isObjectId = (value) =>
  typeof value === "string" && /^[0-9a-f]{24}$/i.test(value);
const refOf = (value) => String(value?._id || value || "");
const toMap = (response) => {
  const map = {};
  for (const item of response?.data || []) {
    if (item?._id) map[String(item._id)] = item;
  }
  return map;
};

/** Turns a raw order row into the display fields used by the table. */
const toDisplayRow = (row, lookups) => {
  const customerRaw = row.customer || row.customerId;
  const customer =
    customerRaw && typeof customerRaw === "object" && customerRaw.fullName
      ? customerRaw
      : lookups.customers[refOf(customerRaw)] ||
        (typeof customerRaw === "string" && !isObjectId(customerRaw)
          ? { fullName: customerRaw }
          : null);

  const items = Array.isArray(row.items) ? row.items : [];
  const rawItems =
    items.length > 0
      ? items
      : row.product || row.productId
        ? [{
            productId: row.product || row.productId,
            variantId: row.variant,
            quantity: row.quantity || 1,
            unitPrice: row.unitPrice,
            totalAmount: row.totalAmount,
          }]
        : [];
  const resolvedItems = rawItems.map((item, index) => {
    const productRaw = item.productId || item.product;
    const productLookup = lookups.products[refOf(productRaw)];
    const product =
      productRaw && typeof productRaw === "object"
        ? { ...productLookup, ...productRaw }
        : productLookup ||
          (typeof productRaw === "string" && !isObjectId(productRaw)
            ? { productName: productRaw }
            : null);
    const variantRaw = item.variantId || item.variant;
    const variantLookup = lookups.variants[refOf(variantRaw)];
    const variant =
      variantRaw &&
      typeof variantRaw === "object" &&
      (variantRaw.variantCombination || variantRaw.variantName || variantRaw.name)
        ? variantRaw
        : variantLookup;
    const quantity = Number(item.quantity || 1);
    const unitPrice = Number(item.unitPrice ?? 0);

    return {
      id: item._id || `${row._id || row.id}-item-${index}`,
      productName:
        product?.productName ||
        product?.name ||
        (row.requiresSiteVisit ? "Site Visit Product" : "Product Order"),
      productCode: product?.productCode || "",
      imageUrl: product?.imageUrl || null,
      variantLabel: formatVariantLabel(variant),
      quantity,
      unitPrice,
      totalAmount: Number(item.totalAmount ?? unitPrice),
      pricePending: Boolean(item.pricePending),
    };
  });
  const firstProduct = resolvedItems[0];
  const productName = firstProduct?.productName || (row.requiresSiteVisit ? "Site Visit Product" : "Product Order");
  const hasOrderTotal = Boolean(Number(row.totalAmount));
  const orderTotal = hasOrderTotal
    ? Number(row.totalAmount)
    : resolvedItems.reduce((sum, item) => sum + item.totalAmount, 0);
  const totalAmount =
    String(row.status || "").toUpperCase() === "DRAFT"
      ? Math.max(0, orderTotal - Number(row.discountAmount || 0))
      : orderTotal;

  const slotRaw =
    row.preferredTimeSlotId ||
    row.siteVisitTimeSlotId ||
    row.fulfillmentGroups?.[0]?.timeSlotId;
  const slot =
    slotRaw && typeof slotRaw === "object"
      ? slotRaw
      : lookups.slots[refOf(slotRaw)];
  const technicianRaw =
    row.technician ||
    row.technicianId ||
    row.fulfillmentGroups?.find((group) => group.technicianId)?.technicianId;
  const technician =
    technicianRaw && typeof technicianRaw === "object"
      ? technicianRaw.fullName || technicianRaw.name
      : lookups.technicians?.[refOf(technicianRaw)]?.name ||
        (typeof technicianRaw === "string" && !isObjectId(technicianRaw)
          ? technicianRaw
          : "");

  return {
    raw: row,
    id: row.id || row._id,
    orderNumber: row.orderNumber || "—",
    customerName: customer?.fullName || "Customer",
    customerMobile: customer?.mobile || "",
    productName,
    imageUrl: firstProduct?.imageUrl || null,
    _resolvedItems: resolvedItems,
    _totalQty: resolvedItems.reduce((sum, item) => sum + item.quantity, 0),
    extraItems: Math.max(resolvedItems.length - 1, 0),
    totalAmount,
    pricePending: resolvedItems.some((item) => item.pricePending) && !hasOrderTotal,
    date:
      row.installationDate ||
      row.preferredDeliveryDate ||
      row.siteVisitDate ||
      row.fulfillmentGroups?.[0]?.date ||
      row.scheduledDate ||
      row.createdAt,
    time: slot?.startTime
      ? `${formatSlotTime(slot.startTime)} – ${formatSlotTime(slot.endTime)}`
      : row.scheduledTime || "",
    technician,
    status:
      String(row.status || "").toUpperCase() === "CANCELLED" &&
      row.paymentDisplayStatus === "REFUND PENDING"
        ? "REFUND_PENDING"
        : String(row.status || "").toUpperCase() === "CANCELLED" &&
          row.paymentDisplayStatus === "REFUNDED"
          ? "REFUND_COMPLETED"
        : row.status || "PENDING",
  };
};

const DashboardProductButton = ({ row, isOpen, theme, onClick }) => {
  const visual = getProductVisual(row.productName, theme, row.imageUrl);
  const ProductIcon = visual.Icon;
  const itemCount = row._resolvedItems.length;

  return (
    <Button
      size="small"
      variant="outlined"
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      onClick={(event) => {
        event.stopPropagation();
        onClick(event);
      }}
      endIcon={
        <KeyboardArrowDown
          sx={{
            fontSize: 16,
            color: "text.secondary",
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 180ms ease",
          }}
        />
      }
      sx={{
        maxWidth: "100%",
        minWidth: 0,
        textTransform: "none",
        borderRadius: "10px",
        px: 1.1,
        py: 0.55,
        borderColor: isOpen ? "primary.main" : theme.palette.divider,
        bgcolor: isOpen ? alpha(theme.palette.primary.main, 0.08) : "background.paper",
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
            alt={row.productName}
            onError={(event) => handleProductImageError(event, visual.fallbackImage)}
            sx={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <ProductIcon sx={{ fontSize: 14, color: visual.accent }} />
        )}
      </Box>
      <Typography variant="caption" sx={{ fontWeight: 700, whiteSpace: "nowrap" }} noWrap>
        {row.productName}
      </Typography>
      {itemCount ? (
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
      ) : null}
    </Button>
  );
};

const DashboardProductPopover = ({
  anchorEl,
  order,
  canViewPayments,
  theme,
  onClose,
  onOpenOrder,
}) => {
  const items = order?._resolvedItems || [];

  return (
    <Popover
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={onClose}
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
          Order Products ({items.length})
        </Typography>
        <Typography variant="caption" sx={{ fontWeight: 750, color: "primary.main" }}>
          #{order?.orderNumber}
        </Typography>
      </Stack>
      <Divider sx={{ mb: 1 }} />
      <Stack spacing={1}>
        {items.map((item) => {
          const visual = getProductVisual(item.productName, theme, item.imageUrl);
          const ProductIcon = visual.Icon;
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
              <Stack direction="row" spacing={1.15} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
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
                    <ProductIcon sx={{ fontSize: 18, color: visual.accent }} />
                  )}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
                  <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }} noWrap>
                    {item.productName}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "text.secondary", display: "block" }} noWrap>
                    {item.variantLabel} · Qty {item.quantity}
                  </Typography>
                </Box>
              </Stack>
              {canViewPayments ? (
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
          const target = order;
          onClose();
          if (target) onOpenOrder(target);
        }}
      >
        Open Full Order Tracking
      </Button>
    </Popover>
  );
};

const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message || "Request failed."}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

const sectionSx = {
  p: { xs: 2, sm: 3 },
  borderRadius: (t) => `${t.shape.borderRadiusXl}px`,
  border: 1,
  borderColor: "divider",
  bgcolor: "background.paper",
  boxShadow: (t) => t.palette.shadows.card,
};

const CountPill = ({ children }) => (
  <Box
    component="span"
    sx={{
      px: 1.1,
      py: 0.25,
      borderRadius: "9999px",
      fontSize: "0.75rem",
      fontWeight: 700,
      bgcolor: (t) => t.palette.tint.primaryStrong,
      color: "primary.main",
    }}
  >
    {children}
  </Box>
);

/** KPI tile: theme card with a palette-colored icon chip. `color` is a palette key. */
const KpiTile = ({ label, value, caption, icon: Icon, color = "primary" }) => (
  <Box
    sx={{
      p: { xs: 1.75, sm: 2.5 },
      borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
      bgcolor: "background.paper",
      border: 1,
      borderColor: "divider",
      boxShadow: (t) => t.palette.shadows.card,
      display: "flex",
      flexDirection: "column",
      gap: 1.25,
      transition:
        "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
      "&:hover": {
        transform: "translateY(-2px)",
        boxShadow: (t) => t.palette.shadows.raised,
        borderColor: (t) => alpha(t.palette[color].main, 0.4),
      },
    }}
  >
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      gap={1}
    >
      <Typography
        sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "text.secondary" }}
      >
        {label}
      </Typography>
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: (t) => `${t.shape.borderRadiusMd}px`,
          display: "grid",
          placeItems: "center",
          bgcolor: (t) => alpha(t.palette[color].main, 0.12),
          color: `${color}.main`,
        }}
      >
        <Icon sx={{ fontSize: 20 }} />
      </Box>
    </Stack>
    <Typography
      sx={{
        fontFamily: (t) => t.typography.h1.fontFamily,
        fontSize: { xs: "1.625rem", sm: "2rem" },
        fontWeight: 600,
        lineHeight: 1,
        letterSpacing: "-0.03em",
        color: "text.primary",
      }}
    >
      {value}
    </Typography>
    <Typography
      sx={{ fontSize: "0.75rem", color: "text.secondary", minHeight: 18 }}
    >
      {caption}
    </Typography>
  </Box>
);

/* ── component ───────────────────────────────────────────────────────── */

export const Dashboard = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const { user } = useAuth();
  const { canRead, canCreate, canUpdate } = usePermission();
  const { notify } = useNotifier();
  const canViewOrders = canRead(PERMISSION_MODULE.ORDERS);
  const canCreateOrders = canCreate(PERMISSION_MODULE.ORDERS);
  const canViewCustomers = canRead(PERMISSION_MODULE.CUSTOMERS);
  const canViewProducts = canRead(PERMISSION_MODULE.PRODUCTS);
  const canViewProductVariants = canRead(PERMISSION_MODULE.PRODUCT_VARIANTS);
  const canViewPayments = canRead(PERMISSION_MODULE.PAYMENTS);
  const canViewTechnicians = canRead(PERMISSION_MODULE.TECHNICIANS);
  const canViewSchedule = canRead(PERMISSION_MODULE.CALENDAR);
  const canViewPricing = canRead(PERMISSION_MODULE.PRICING);
  const showDashboardOrderShortcuts = false;

  const { data, isLoading, error, reload } = useApi(() => getDashboard(), []);
  const { data: lookupData, error: lookupError, reload: reloadLookups } = useApi(async () => {
    const [customers, products, variants, slots, technicians] = await Promise.all([
      canViewCustomers ? listCustomers() : Promise.resolve({ data: [] }),
      canViewProducts ? listMaster("products", { limit: 1000 }) : Promise.resolve({ data: [] }),
      canViewProductVariants ? listMaster("product-variants", { limit: 1000 }) : Promise.resolve({ data: [] }),
      canViewSchedule ? listMaster("time-slots") : Promise.resolve({ data: [] }),
      canViewTechnicians ? listTechnicians() : Promise.resolve({ data: [] }),
    ]);
    return {
      customers: toMap(customers),
      products: toMap(products),
      variants: toMap(variants),
      slots: toMap(slots),
      catalog: products?.data || [],
      technicians: toMap(technicians),
    };
  }, [canViewCustomers, canViewProductVariants, canViewProducts, canViewSchedule, canViewTechnicians]);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [productPopoverState, setProductPopoverState] = useState({ anchor: null, row: null });

  const newOrderRoute = ROUTES.ORDER_NEW;
  const ordersRoute = ROUTES.ORDERS;

  const handleOpenOrder = async (row) => {
    try {
      const res = await getOrder(row.id || row._id);
      setSelectedOrder(res?.data || res);
      setIsOrderOpen(true);
    } catch (requestError) {
      notify({ severity: "error", message: requestError.message || "Unable to load order details." });
    }
  };

  const kpis = data?.kpis || data?.kpi || {};
  const todayOrders = data?.todayOrders || [];
  const catalog = lookupData?.catalog || [];
  const availableTechnicians = (lookupData?.technicians?.data || []).filter(
    (row) => row.isAvailable !== false,
  ).length;

  const rows = useMemo(() => {
    const lookups = lookupData || { customers: {}, products: {}, variants: {}, slots: {} };
    return todayOrders.map((row) => toDisplayRow(row, lookups));
  }, [todayOrders, lookupData]);

  const completed = kpis.completedOrders ?? 0;
  const pending = kpis.pendingOrders ?? 0;
  const closedRate =
    completed + pending
      ? Math.round((completed / (completed + pending)) * 100)
      : 0;
  const firstName = user?.fullName?.split(" ")[0];

  const todayFormatted = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (error || lookupError) {
    return (
      <PageStack>
        <ErrorPanel
          error={error || lookupError}
          onRetry={error ? reload : reloadLookups}
        />
      </PageStack>
    );
  }

  return (
    <PageStack>
      {/* ── Header: screen title + primary action ── */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        gap={2}
      >
        <Box>
          {firstName ? (
            <Typography
              variant="body2"
              color="text.secondary"
              fontWeight={600}
              sx={{ mb: 0.5 }}
            >
              Welcome back, {firstName}
            </Typography>
          ) : null}
          <Typography
            variant="h2"
          >
            Orders Dashboard
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            {todayFormatted}
          </Typography>
        </Box>
        {canCreateOrders && showDashboardOrderShortcuts ? <Button
          variant="contained"
          size="large"
          startIcon={<AddRounded />}
          onClick={() => navigate(newOrderRoute)}
        >
          New Order
        </Button> : null}
      </Stack>

      {/* ── KPI cards ── */}
      {canViewOrders ? <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" },
          gap: { xs: 1.5, sm: 2 },
        }}
      >
        {isLoading ? (
          <Box sx={{ gridColumn: "1 / -1" }}>
            <Loader fullScreen={false} />
          </Box>
        ) : (
          <>
            <KpiTile
              label="Today's Orders"
              value={kpis.ordersToday ?? kpis.todayOrders ?? todayOrders.length}
              caption="Created today"
              icon={TodayRounded}
              color="info"
            />
            <KpiTile
              label="Pending"
              value={pending}
              caption="Awaiting completion"
              icon={HourglassEmptyRounded}
              color="warning"
            />
            <KpiTile
              label="Completed"
              value={completed}
              caption={`${closedRate}% of active orders`}
              icon={TaskAltRounded}
              color="success"
            />
            {canViewTechnicians ? <KpiTile
              label="Technicians Available"
              value={availableTechnicians}
              caption="Ready for assignment"
              icon={EngineeringOutlined}
              color="primary"
            /> : null}
          </>
        )}
      </Box> : null}

      {/* ── Today's orders ── */}
      {canViewOrders ? <Paper elevation={0} sx={sectionSx}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: 2.5 }}
        >
          <Box>
            <Stack direction="row" alignItems="center" gap={1.25}>
              <Typography variant="h3">Today&apos;s Orders</Typography>
              {!isLoading && rows.length ? (
                <CountPill>{rows.length}</CountPill>
              ) : null}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Orders booked today and their current progress
            </Typography>
          </Box>
          <Button
            size="small"
            endIcon={<ArrowOutwardRounded sx={{ fontSize: 16 }} />}
            onClick={() => navigate(ordersRoute)}
            sx={{ whiteSpace: "nowrap", flexShrink: 0, ml: 1 }}
          >
            View all
          </Button>
        </Stack>

        {isLoading ? (
          <Loader fullScreen={false} />
        ) : !rows.length ? (
          <EmptyState
            message={DASHBOARD.FLOW_EMPTY || "No orders booked today yet."}
            actionLabel={showDashboardOrderShortcuts ? "Book New Order" : undefined}
            onAction={showDashboardOrderShortcuts ? () => navigate(newOrderRoute) : undefined}
          />
        ) : (
          <>
            {/* Desktop / tablet: table */}
            <Box
              sx={{
                display: { xs: "none", md: "block" },
                overflowX: "auto",
                border: 1,
                borderColor: "divider",
                borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
              }}
            >
              <Table sx={{ minWidth: canViewPayments ? 980 : 880 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Order</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Product</TableCell>
                    {canViewPayments ? <TableCell align="right">Amount</TableCell> : null}
                    <TableCell>Schedule</TableCell>
                    <TableCell>Technician</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">ACTIONS</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => {
                    const isProductMenuOpen =
                      Boolean(productPopoverState.anchor) &&
                      productPopoverState.row?.id === row.id;
                    return (
                    <TableRow
                      key={row.id}
                      hover
                      sx={{ cursor: "pointer" }}
                      onClick={() => handleOpenOrder(row)}
                    >
                      <TableCell sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                        {row.orderNumber}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" gap={1.5}>
                          <Avatar
                            sx={{
                              width: 36,
                              height: 36,
                              fontSize: "0.8rem",
                              bgcolor: (t) => t.palette.tint.primaryStrong,
                              color: "primary.main",
                            }}
                          >
                            {initials(row.customerName)}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={700} noWrap>
                              {row.customerName}
                            </Typography>
                            {row.customerMobile ? (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {row.customerMobile}
                              </Typography>
                            ) : null}
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell onClick={(event) => event.stopPropagation()}>
                        <DashboardProductButton
                          row={row}
                          isOpen={isProductMenuOpen}
                          theme={theme}
                          onClick={(event) =>
                            setProductPopoverState({ anchor: event.currentTarget, row })
                          }
                        />
                      </TableCell>
                      {canViewPayments ? (
                        <TableCell align="right">
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 750,
                              fontVariantNumeric: "tabular-nums",
                              color: row.pricePending ? "text.secondary" : "primary.dark",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {row.pricePending ? "Pending Quote" : formatCurrency(row.totalAmount)}
                          </Typography>
                        </TableCell>
                      ) : null}
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {row.date ? formatDate(row.date) : "—"}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {row.time || "Slot pending"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          color={
                            row.technician ? "text.primary" : "text.secondary"
                          }
                        >
                          {row.technician || "Unassigned"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <StatusChip code={row.status} label={row.status} />
                      </TableCell>
                      <TableCell
                        align="right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Tooltip title="View order details">
                          <IconButton
                            size="small"
                            color="primary"
                            aria-label="View order details"
                            onClick={() => handleOpenOrder(row)}
                          >
                            <VisibilityOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Box>

            {/* Phones: card list */}
            <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
              {rows.map((row) => (
                <Box
                  key={row.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open order ${row.orderNumber}`}
                  onClick={() => handleOpenOrder(row)}
                  onKeyDown={(event) => {
                    if (
                      event.target === event.currentTarget &&
                      (event.key === "Enter" || event.key === " ")
                    ) {
                      event.preventDefault();
                      handleOpenOrder(row);
                    }
                  }}
                  sx={{
                    all: "unset",
                    boxSizing: "border-box",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.25,
                    p: 2,
                    borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
                    border: 1,
                    borderColor: "divider",
                    bgcolor: "background.paper",
                    "&:focus-visible": {
                      boxShadow: (t) => t.palette.shadows.focus,
                    },
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography fontWeight={800}>{row.orderNumber}</Typography>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      {canViewPayments ? (
                        <Typography variant="body2" fontWeight={800} color="primary.main">
                          {row.pricePending ? "Pending Quote" : formatCurrency(row.totalAmount)}
                        </Typography>
                      ) : null}
                      <StatusChip code={row.status} label={row.status} />
                    </Stack>
                  </Stack>
                  <Stack direction="row" alignItems="center" gap={1.25}>
                    <Avatar
                      src={resolveProductImage(row.imageUrl)}
                      alt={row.productName}
                      variant="rounded"
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: "12px",
                        bgcolor: (t) => t.palette.tint.primaryStrong,
                        color: "primary.main",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                      }}
                    >
                      {initials(row.productName)}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={700} noWrap>
                        {row.customerName}
                      </Typography>
                      <DashboardProductButton
                        row={row}
                        isOpen={
                          Boolean(productPopoverState.anchor) &&
                          productPopoverState.row?.id === row.id
                        }
                        theme={theme}
                        onClick={(event) =>
                          setProductPopoverState({ anchor: event.currentTarget, row })
                        }
                      />
                    </Box>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {row.date ? formatDate(row.date) : "—"} ·{" "}
                    {row.time || "Slot pending"} ·{" "}
                    {row.technician || "Unassigned"}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </>
        )}
      </Paper> : null}

      <DashboardProductPopover
        anchorEl={productPopoverState.anchor}
        order={productPopoverState.row}
        canViewPayments={canViewPayments}
        theme={theme}
        onClose={() => setProductPopoverState({ anchor: null, row: null })}
        onOpenOrder={handleOpenOrder}
      />

      {/* ── Product catalog (Admin) — click a product to start an order ── */}
      {canViewProducts && showDashboardOrderShortcuts && (
        <Paper elevation={0} sx={sectionSx}>
          <Box sx={{ mb: 2.5 }}>
            <Typography variant="h3">
              {DASHBOARD.CATALOG_TITLE || "Product Catalog"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Tap a product to start a new order
            </Typography>
          </Box>
          {!catalog.length ? (
            <EmptyState
              message={DASHBOARD.CATALOG_EMPTY || "No products in catalog."}
            />
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2, 1fr)",
                  md: "repeat(3, 1fr)",
                  lg: "repeat(4, 1fr)",
                },
                gap: 2,
              }}
            >
              {catalog.map((item) => {
                const name = item.productName || item.name || "Product";
                return (
                  <Box
                    key={item._id || item.id || name}
                    component={canCreateOrders ? "button" : "div"}
                    type={canCreateOrders ? "button" : undefined}
                    aria-label={canCreateOrders ? `Start a new order with ${name}` : undefined}
                    onClick={canCreateOrders ? () => navigate(newOrderRoute) : undefined}
                    sx={{
                      all: "unset",
                      boxSizing: "border-box",
                      cursor: "pointer",
                      position: "relative",
                      overflow: "hidden",
                      aspectRatio: "4 / 5",
                      borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
                      boxShadow: (t) => t.palette.shadows.card,
                      transition: "transform 200ms ease, box-shadow 200ms ease",
                      "&:hover": {
                        transform: "translateY(-4px)",
                        boxShadow: (t) => t.palette.shadows.raised,
                      },
                      "&:hover img": { transform: "scale(1.07)" },
                      "&:hover .go": { bgcolor: "primary.main", color: "#fff" },
                      "&:focus-visible": {
                        boxShadow: (t) => t.palette.shadows.focus,
                      },
                    }}
                  >
                    <Box
                      component="img"
                      src={resolveProductImage(item.imageUrl)}
                      alt=""
                      loading="lazy"
                      sx={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        transition: "transform 400ms ease",
                      }}
                    />
                    <Box
                      aria-hidden="true"
                      sx={{
                        position: "absolute",
                        inset: 0,
                        background:
                          "linear-gradient(180deg, rgba(6,29,27,0) 45%, rgba(6,29,27,0.88) 100%)",
                      }}
                    />
                    <Stack
                      direction="row"
                      alignItems="flex-end"
                      justifyContent="space-between"
                      gap={1}
                      sx={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 0,
                        p: 2,
                        color: "#fff",
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          fontWeight={700}
                          noWrap
                          sx={{
                            color: "#fff",
                            fontFamily: (t) => t.typography.h1.fontFamily,
                          }}
                        >
                          {name}
                        </Typography>
                        {canViewPricing && item.price != null ? (
                          <Typography
                            variant="body2"
                            sx={{
                              color: "rgba(255,255,255,0.85)",
                              fontWeight: 600,
                            }}
                          >
                            {formatCurrency(item.price)}
                          </Typography>
                        ) : (
                          <Typography
                            variant="caption"
                            sx={{ color: "rgba(255,255,255,0.7)" }}
                          >
                            New order
                          </Typography>
                        )}
                      </Box>
                      <Box
                        className="go"
                        sx={{
                          width: 34,
                          height: 34,
                          borderRadius: "50%",
                          display: "grid",
                          placeItems: "center",
                          flexShrink: 0,
                          bgcolor: "rgba(255,255,255,0.9)",
                          color: "primary.dark",
                          transition: "all 160ms ease",
                        }}
                      >
                        <ChevronRightRounded />
                      </Box>
                    </Stack>
                  </Box>
                );
              })}
            </Box>
          )}
        </Paper>
      )}

      {/* ── Order details drawer ── */}
      {isOrderOpen && (
        <Suspense fallback={null}>
          <OrderDetailsDrawer
            open={isOrderOpen}
            order={selectedOrder}
            onClose={() => {
              setIsOrderOpen(false);
              setSelectedOrder(null);
            }}
            refresh={reload}
            canWrite={canUpdate(PERMISSION_MODULE.ORDERS)}
            canReadInvoices={canRead(PERMISSION_MODULE.INVOICES)}
            canWriteInvoices={canCreate(PERMISSION_MODULE.INVOICES)}
            canReadPayments={canRead(PERMISSION_MODULE.PAYMENTS)}
            canCreatePayments={canCreate(PERMISSION_MODULE.PAYMENTS)}
            canUpdatePayments={canUpdate(PERMISSION_MODULE.PAYMENTS)}
            canReadRefunds={canRead(PERMISSION_MODULE.REFUNDS)}
            canUpdateRefunds={canUpdate(PERMISSION_MODULE.REFUNDS)}
            canReadTechnicians={canViewTechnicians}
            canReadAddresses={canRead(PERMISSION_MODULE.CUSTOMER_ADDRESSES)}
          />
        </Suspense>
      )}
    </PageStack>
  );
};

export default Dashboard;
