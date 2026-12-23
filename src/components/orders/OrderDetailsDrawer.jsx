/**
 * @file OrderDetailsDrawer.jsx
 * @description Unified right-side Order Tracking drawer used by OrderCalendar.jsx (visits)
 *   and Orders.jsx (orders list).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";

import CheckOutlined from "@mui/icons-material/CheckOutlined";
import Close from "@mui/icons-material/Close";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import PrintOutlined from "@mui/icons-material/PrintOutlined";
import SyncOutlined from "@mui/icons-material/SyncOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";

import { COMMON, ORDERS } from "../../constants/Content.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import {
  allocateVisit,
  assignOrderTechnician,
  confirmOrder,
  generateOrderInvoice,
  getAvailableSlots,
  getOrder,
  getOrderInvoice,
  listOrderStatuses,
  listTechnicians,
  listPaymentMethods,
  createAuditLog,
  getAddress,
  recordOrderPayment,
  updateOrder,
  updateOrderPaymentAdjustments,
  patchOrderStatus,
  updateOrderSiteVisitQuote,
  updateOrderFulfillmentGroup,
} from "../../services/api.js";
import {
  formatCurrency,
  formatTextField,
  humanize,
  todayIstDate,
} from "../../utils/format.js";
import InvoicePreview from "./InvoicePreview.jsx";
import SchedulePicker from "./SchedulePicker.jsx";
import {
  formatShortDate,
  formatSlotTimeLabel,
  getProductVisual,
  handleProductImageError,
  getStatusThemeMeta,
  renderBackendWorkflowProgress,
  ORDER_DURATION_MINUTES,
  refId,
} from "./orderTrackingConfig.js";

const EMPTY_LOOKUP = Object.freeze({});

const installmentLabel = (index) => {
  const labels = ["First", "Second", "Third", "Fourth", "Fifth"];
  return `${labels[index] || `${index + 1}th`} payment`;
};

const getScheduleDateInput = (order, fallback) => {
  const dateValue =
    order?.fulfillmentGroups?.find((group) => group.type === "SITE_VISIT")?.date ||
    order?.siteVisitDate ||
    order?.preferredDeliveryDate ||
    order?.installationDate ||
    order?.fulfillmentGroups?.[0]?.date ||
    fallback;
  if (!dateValue) return todayIstDate();

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return todayIstDate();
  const dateInput = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return dateInput < todayIstDate() ? todayIstDate() : dateInput;
};

function PaymentDrawer({
  open, onClose, order, orderNumber, theme, targetOrderId,
  hasSiteVisitFlow, hasSavedSiteVisitQuote, canEnterSiteVisitQuote,
  canCollectPayment, canRefund, isFullyPaid,
  siteVisitQuoteInput, setSiteVisitQuoteInput, savingSiteVisitQuote, handleSaveSiteVisitQuote,
  invoiceObj, payments, paymentMethods, paidAmount, adjustedTotal, balanceDue,
  discountAmount, setDiscountAmount, discountValue, canAdjustPayment, savingAdjustments,
  handleSaveAdjustments, installmentAmount, setInstallmentAmount, installmentMethod,
  setInstallmentMethod, installmentReference, setInstallmentReference, recordingPayment,
  handleRecordPayment, refundStatus, refundStatusDraft, showRefundStatus, savingRefundStatus,
  handleRefundStatusChange, displayPaymentStatus, isCancelledOrder,
}) {
  const siteVisitQuote = Number(order?.siteVisitReport?.quotedAmount || 0);
  const siteVisitItem = order?.items?.[0] || {};
  const siteVisitCgst = Number(siteVisitItem.cgstAmount ?? siteVisitQuote * Number(siteVisitItem.cgstRate || 0) / 100);
  const siteVisitSgst = Number(siteVisitItem.sgstAmount ?? siteVisitQuote * Number(siteVisitItem.sgstRate || 0) / 100);
  const siteVisitTax = Number(order?.taxAmount || siteVisitCgst + siteVisitSgst);
  const displayFinalAmount = hasSiteVisitFlow
    ? Math.max(0, siteVisitQuote + siteVisitTax - Number(discountValue || 0))
    : adjustedTotal;
  const displayBalanceDue = hasSiteVisitFlow
    ? Math.max(0, displayFinalAmount - Number(paidAmount || 0))
    : balanceDue;
  const maximumDiscount = Math.max(0, Math.round((Number(hasSiteVisitFlow ? siteVisitQuote + siteVisitTax - Number(paidAmount || 0) : displayBalanceDue) + Number.EPSILON) * 100) / 100);
  const moneyRow = (label, value, color = "text.primary") => (
    <Stack direction="row" justifyContent="space-between" alignItems="center">
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={750} color={color}>{formatCurrency(value)}</Typography>
    </Stack>
  );

  return (
    <Drawer open={open} onClose={onClose} anchor="right" sx={{ zIndex: (value) => value + 2 }}
      PaperProps={{ sx: { width: { xs: "100%", sm: 470 }, maxWidth: "100vw", p: 0, borderRadius: { xs: 0, sm: "16px 0 0 16px" } } }}>
      <Box sx={{ p: 2.5, borderBottom: `1px solid ${theme.palette.divider}`, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <Box><Typography variant="h6" fontWeight={800}>{isFullyPaid ? "Payment Details" : "Manage Payments"}</Typography><Typography variant="body2" color="text.secondary">Order #{orderNumber}</Typography></Box>
        <IconButton onClick={onClose} size="small" aria-label="Close payment drawer"><Close fontSize="small" /></IconButton>
      </Box>
      <Box sx={{ p: 2.5, overflowY: "auto" }}>
        {hasSiteVisitFlow && !hasSavedSiteVisitQuote ? (
          <Box sx={{ p: 1.75, mb: 2, border: `1px solid ${theme.palette.divider}`, borderRadius: "12px" }}>
            <Typography variant="subtitle2" fontWeight={800}>Quotation Amount</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1.25 }}>Amounts and payments unlock after the site visit quote is generated.</Typography>
            {canEnterSiteVisitQuote ? <Stack spacing={1}><TextField label="Quotation amount (₹)" type="number" size="small" value={siteVisitQuoteInput} onChange={(event) => setSiteVisitQuoteInput(event.target.value)} onKeyDown={(event) => { if (["+", "e", "E"].includes(event.key)) event.preventDefault(); }} InputLabelProps={{ shrink: true }} inputProps={{ min: 0.01, step: "0.01" }} /><Button variant="contained" size="small" onClick={handleSaveSiteVisitQuote} disabled={savingSiteVisitQuote || Number(siteVisitQuoteInput) <= 0}>{savingSiteVisitQuote ? "Saving..." : "Save quotation"}</Button></Stack> : null}
          </Box>
        ) : (
          <>
            <Box sx={{ p: 1.75, mb: 2, borderRadius: "12px", bgcolor: theme.palette.surface?.subtle || "background.default", border: `1px solid ${theme.palette.divider}` }}>
              <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1.25 }}>Final Amount</Typography>
              <Stack spacing={1}>{moneyRow("Quotation Amount", hasSiteVisitFlow ? siteVisitQuote : order?.totalAmount)}{hasSiteVisitFlow ? <>{moneyRow("CGST", siteVisitCgst, "success.main")}{moneyRow("SGST", siteVisitSgst, "success.main")}</> : null}{moneyRow("Discount", discountValue, "success.main")}{moneyRow("Final Amount", displayFinalAmount, "primary.main")}{moneyRow("Amount Paid", paidAmount, "success.main")}{displayBalanceDue > 0 ? moneyRow("Balance Due", displayBalanceDue, "warning.main") : null}</Stack>
            </Box>
            {canAdjustPayment ? <Box sx={{ mb: 2 }}><Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>Discount Management</Typography><Stack direction="row" spacing={1}><TextField fullWidth label="Discount (₹)" type="number" size="small" value={discountAmount} onChange={(event) => { const value = event.target.value; const enteredAmount = Number(value); setDiscountAmount(value !== "" && Number.isFinite(enteredAmount) && enteredAmount > maximumDiscount ? String(maximumDiscount) : value); }} inputProps={{ min: 0, max: maximumDiscount, step: "0.01" }} /><Button variant="outlined" onClick={handleSaveAdjustments} disabled={savingAdjustments || discountValue < 0 || discountValue > maximumDiscount}>{savingAdjustments ? "Saving..." : "Apply"}</Button></Stack></Box> : null}
            <Chip icon={<PaymentsOutlined />} label={`Payment Status: ${displayPaymentStatus}`} color={isFullyPaid ? "success" : "warning"} variant="outlined" sx={{ mb: 2, fontWeight: 700 }} />
             {canCollectPayment && displayBalanceDue > 0 ? <Box sx={{ p: 1.75, mb: 2, border: `1px solid ${theme.palette.divider}`, borderRadius: "12px" }}><Typography variant="subtitle2" fontWeight={800}>Collect Payment</Typography><Stack spacing={1} sx={{ mt: 1 }}><TextField label="Amount received (₹)" type="number" size="small" value={installmentAmount} onChange={(event) => {
              const value = event.target.value;
              const maximumAmount = Math.round((Number(displayBalanceDue) + Number.EPSILON) * 100) / 100;
              const enteredAmount = Number(value);
              setInstallmentAmount(
                value !== "" && Number.isFinite(enteredAmount) && enteredAmount > maximumAmount
                  ? String(maximumAmount)
                  : value,
              );
             }} inputProps={{ min: 0.01, max: displayBalanceDue, step: "0.01" }} helperText={`Maximum payable: ${formatCurrency(displayBalanceDue)}`} /><TextField select label="Payment method" size="small" value={installmentMethod} onChange={(event) => setInstallmentMethod(event.target.value)}>{paymentMethods.map((method) => <MenuItem key={method._id} value={method.methodName}>{method.methodName}</MenuItem>)}</TextField>{!String(installmentMethod).toLowerCase().includes("cash") ? <TextField label="Transaction / reference no." size="small" value={installmentReference} onChange={(event) => setInstallmentReference(event.target.value)} /> : null}<Button variant="contained" onClick={handleRecordPayment} disabled={recordingPayment || !installmentMethod || Number(installmentAmount) <= 0}>{recordingPayment ? "Saving..." : "Record payment"}</Button></Stack></Box> : null}
            <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>Payment History</Typography>
            {payments.length ? <Stack spacing={1} sx={{ mb: 2 }}>            {payments.map((payment, index) => <Box key={payment._id || index} sx={{ p: 1.25, borderBottom: `1px solid ${theme.palette.divider}` }}><Stack direction="row" justifyContent="space-between"><Typography variant="body2">#{payment.installmentNumber || index + 1} · {payment.paymentMethod || "Payment"}</Typography><Typography variant="body2" fontWeight={750}>{formatCurrency(payment.amount)}</Typography></Stack><Typography variant="caption" color="text.secondary">{payment.createdAt ? new Date(payment.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "Recorded payment"}</Typography></Box>)}</Stack> : <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>No payments recorded.</Typography>}
            {showRefundStatus ? <Box sx={{ p: 1.75, mb: 2, border: `1px solid ${theme.palette.divider}`, borderRadius: "12px" }}><Typography variant="subtitle2" fontWeight={800}>{refundStatus === "PROCESSED" ? "Refunded" : "Refund Pending"}</Typography><Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>Refund amount: {formatCurrency(paidAmount)}</Typography>{canRefund ? <Stack spacing={1}><TextField select fullWidth size="small" label="Refund status" value={refundStatusDraft} onChange={handleRefundStatusChange} disabled={savingRefundStatus}>{(order?.workflow?.payment?.allowedRefundStatuses || []).map((status) => <MenuItem key={status.code} value={status.code}>{status.label}</MenuItem>)}</TextField><Button variant="outlined" size="small" onClick={() => handleRefundStatusChange({ currentTarget: { tagName: "BUTTON" }, target: { value: refundStatusDraft } })} disabled={savingRefundStatus || refundStatusDraft === refundStatus}>{savingRefundStatus ? "Updating..." : "Update"}</Button></Stack> : null}</Box> : null}
          </>
        )}
      </Box>
    </Drawer>
  );
}

const formatAddress = (address) => {
  if (!address || typeof address !== "object") return "Service address not specified";
  const lines = [
    ["Type", address.label],
    ["Door No", address.doorNo],
    ["Apartment", address.apartmentName],
    ["Street", address.street],
    ["Area", address.area],
    ["Landmark", address.landmark],
    ["City", address.city],
    ["State", address.state],
    ["Pincode", address.pincode],
  ].filter(([, value]) => Boolean(value));

  if (!lines.length) return "Service address not specified";

  return (
    <Stack spacing={0.35}>
      {lines.map(([title, value]) => (
        <Box key={title} sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Typography component="span" variant="body2" sx={{ minWidth: 82, color: "text.secondary", fontWeight: 700 }}>
            {title}:
          </Typography>
          <Typography component="span" variant="body2" sx={{ color: "text.primary" }}>
            {value}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
};

const FulfillmentStepper = ({ progress, isSiteVisit, statusError = "" }) => {
  const theme = useTheme();
  if (!progress) {
    return (
      <Typography variant="caption" color="text.secondary">
        {statusError || "Workflow data is unavailable."}
      </Typography>
    );
  }
  const { steps, isCancelled, progressPercent } = progress;
  if (!steps.length) {
    return (
      <Typography variant="caption" color="text.secondary">
        {statusError || "Tracking statuses are not configured in the backend."}
      </Typography>
    );
  }
  return (
    <Box sx={{ overflowX: "auto", pb: 1 }}>
      <Box sx={{ position: "relative", minWidth: isSiteVisit ? 680 : 480, pt: 0.5 }}>
        <Box
          sx={{
            position: "absolute",
            top: 16,
            left: `calc(${50 / steps.length}% + 12px)`,
            right: `calc(${50 / steps.length}% + 12px)`,
            height: 3,
            borderRadius: 99,
            bgcolor: isCancelled ? "error.main" : theme.palette.divider,
          }}
        >
          <Box
            sx={{
              width: `${progressPercent}%`,
              height: "100%",
              borderRadius: 99,
              bgcolor: isCancelled ? "error.main" : "primary.main",
              transition: "width 300ms ease",
            }}
          />
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
            gap: 1,
            position: "relative",
          }}
        >
          {steps.map((step) => {
            const complete = step.isCompleted || step.isCurrent;
            const current = step.isCurrent;
            const StepIcon = step.Icon;
            return (
              <Box key={step.key} sx={{ minWidth: 0, textAlign: "center" }}>
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    mx: "auto",
                    mb: 0.75,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "50%",
                    border: "2px solid",
                    borderColor: isCancelled ? "error.main" : complete ? "primary.main" : "divider",
                    bgcolor: isCancelled ? "error.main" : complete ? "primary.main" : "background.paper",
                    color: isCancelled ? "error.contrastText" : complete ? "primary.contrastText" : "text.secondary",
                    fontSize: "0.75rem",
                    fontWeight: 800,
                  }}
                >
                  {complete && !current ? <CheckOutlined sx={{ fontSize: 16 }} /> : current ? <StepIcon sx={{ fontSize: 16 }} /> : step.stepNumber}
                </Box>
                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    fontWeight: complete ? 750 : 600,
                    color: isCancelled ? "error.main" : complete ? "primary.main" : "text.secondary",
                    lineHeight: 1.25,
                  }}
                >
                  {step.shortLabel || step.label}
                </Typography>
                <Typography variant="caption" sx={{ color: "text.secondary", fontSize: "0.68rem" }}>
                  {step.dateLabel || (step.date ? formatShortDate(step.date) : "Pending")}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};

const FulfillmentGroupCard = ({
  order,
  group,
  items,
  technicians,
  orderStatuses,
  orderStatusError,
  technicianLoadError,
  isCancelledOrder,
  assigning,
  statusUpdating,
  onAssign,
  onStatusUpdate,
}) => {
  const theme = useTheme();
  const workflow = group.workflow;
  const currentStatus = workflow?.currentStatus || "";
  const assignedTechnician = group.technicianId || order?.technicianId;
  const currentTechnicianId = refId(assignedTechnician);
  const assignedTechnicianRecord = typeof assignedTechnician === "object"
    ? assignedTechnician
    : technicians.find((technician) => refId(technician) === currentTechnicianId);
  const [selectedTechnicianId, setSelectedTechnicianId] = useState(currentTechnicianId);
  const [selectedStatus, setSelectedStatus] = useState(currentStatus);
  const [cancelReason, setCancelReason] = useState("");
  const [reassignOpen, setReassignOpen] = useState(false);
  const isSiteVisit = group.type === "SITE_VISIT";
  const isQuoteManagementStage = Boolean(isSiteVisit && workflow?.allowedActions?.canManageQuote);
  const groupItems = items.filter(
    (item) =>
      item.scheduleGroupKey === group.key ||
      item.scheduleGroupKey === group.type ||
      (!item.scheduleGroupKey && item.requiresSiteVisit === isSiteVisit),
  );
  const itemNames = [...new Set(groupItems.map((item) => item.title).filter(Boolean))];
  const requiredSkillIds = [...new Set(groupItems.flatMap((item) => item.variantSkillIds || []))];
  const isInstallationStage = Boolean(workflow?.isInstallationStage);
  const eligibleTechnicians = technicians.filter((technician) => {
    if (refId(technician) === currentTechnicianId) return true;
    if (technician.isAvailable === false || technician.isActive === false) return false;
    const skillIds = new Set((technician.skillIds || []).map(refId));
    return requiredSkillIds.every((skillId) => skillIds.has(skillId));
  });
  const scheduleTime = formatSlotTimeLabel({ startTime: group.startTime, endTime: group.endTime });
  const tracking = useMemo(() => renderBackendWorkflowProgress(workflow), [workflow]);
  useEffect(() => {
    setSelectedTechnicianId(currentTechnicianId);
    setSelectedStatus(currentStatus);
    setCancelReason("");
  }, [currentTechnicianId, currentStatus]);

  const visibleStatuses = (workflow?.allowedNextSteps || []).filter(
    (status) => status.selectorVisible !== false,
  );
  const canAssignTechnician = Boolean(workflow?.allowedActions?.canAssignTechnician);
  const cancelStatus = workflow?.allowedActions?.canCancel
    ? workflow.allowedActions.cancelStatus
    : null;
  const selectedStatusIsCancellation = Boolean(
    cancelStatus && selectedStatus === cancelStatus,
  );
  const hasWorkflowActions = Boolean(
    canAssignTechnician ||
      workflow?.allowedActions?.canStartVisit ||
      workflow?.allowedActions?.canCompleteVisit ||
      workflow?.allowedActions?.canUpdateStatus ||
      workflow?.allowedActions?.canCancel,
  );
  const assignmentStage = Boolean(workflow?.isTechnicianAssignmentStage);
  const technicianAllocationStage = assignmentStage || (canAssignTechnician && !currentTechnicianId);
  const configuredStatus = orderStatuses.find((status) => status.code === currentStatus);
  const configuredStatusLabel =
    configuredStatus?.flowLabels?.[isSiteVisit ? "SITE_VISIT" : "ORDER"] ||
    configuredStatus?.label ||
    humanize(currentStatus);
  const hasSavedSiteVisitQuote = Boolean(workflow?.siteVisitQuote?.approved);
  const visitScheduledLabel = orderStatuses.find((status) =>
    /visit.*scheduled|scheduled.*visit/i.test(`${status.code || ""} ${status.label || ""}`),
  )?.flowLabels?.SITE_VISIT || "Visit Scheduled";
  const currentStatusLabel =
    isSiteVisit && !hasSavedSiteVisitQuote && /quote/i.test(`${currentStatus} ${configuredStatusLabel}`)
      ? visitScheduledLabel
      : configuredStatusLabel;
  const isOnHold = /hold/i.test(`${currentStatus} ${currentStatusLabel}`);
  const statusIsCancelled = (status) => /cancel/i.test(`${status?.code || ""} ${status?.label || ""}`);
  const statusIsConfirm = (status) => /confirm/i.test(`${status?.code || ""} ${status?.label || ""}`);
  const statusIsCompleted = (status) => /completed|done/i.test(`${status?.code || ""} ${status?.label || ""}`);
  const statusIsInProgress = /in[_ -]?progress/i.test(`${currentStatus} ${currentStatusLabel}`);
  const selectableStatuses = technicianAllocationStage
    ? [{ code: "ASSIGN_TECHNICIAN", label: "Assign" }, ...visibleStatuses.filter((status) => statusIsCancelled(status))]
    : isOnHold
    ? visibleStatuses.filter((status) => statusIsConfirm(status) || statusIsCancelled(status))
    : visibleStatuses.filter((status) => !statusIsCompleted(status) || statusIsInProgress);
  useEffect(() => {
    if (!canAssignTechnician) setReassignOpen(false);
  }, [canAssignTechnician]);

  return (
    <>
    <Box
      sx={{
        minWidth: 0,
        p: 2,
        border: `1px solid ${theme.palette.divider}`,
        borderRadius: "14px",
        bgcolor: theme.palette.surface?.subtle || "background.default",
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} sx={{ mb: 1.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 750 }}>
            {isSiteVisit
              ? `${itemNames[0] || "Site Visit"} · ${isInstallationStage ? "Installation" : "Site Visit"}`
              : "Product Installation"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {itemNames.join(", ") || "Order fulfillment"}
            {group.date ? ` · ${formatShortDate(group.date)}` : ""}
            {scheduleTime ? ` · ${scheduleTime}` : ""}
          </Typography>
        </Box>
        <Chip size="small" variant="outlined" label={currentStatusLabel} />
      </Stack>

      <FulfillmentStepper
        progress={tracking}
        isSiteVisit={isSiteVisit}
        statusError={orderStatusError}
      />
    </Box>
    {!isQuoteManagementStage && hasWorkflowActions ? (
    <Box sx={{ mt: 1.5, p: 2, border: `1px solid ${theme.palette.divider}`, borderRadius: "14px", bgcolor: theme.palette.surface?.subtle || "background.default", display: isCancelledOrder ? "none" : undefined }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 750, mb: 1.25 }}>Workflow Actions</Typography>
      <Divider sx={{ my: 1.5 }} />

      <Stack spacing={1.25}>
          {canAssignTechnician && (technicianAllocationStage || reassignOpen) ? <>
          <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700 }}>
            {isSiteVisit && !isInstallationStage ? "Site visit technician" : "Installation technician"}
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "flex-start" }}>
            <TextField
              select
              size="small"
              fullWidth
              label="Assign technician"
              value={selectedTechnicianId}
              onChange={(event) => setSelectedTechnicianId(event.target.value)}
              disabled={!canAssignTechnician}
            >
              <MenuItem value="" disabled>Select available technician</MenuItem>
              {currentTechnicianId && !eligibleTechnicians.some(
                (technician) => refId(technician) === currentTechnicianId,
              ) ? (
                <MenuItem value={currentTechnicianId} disabled>
                  {assignedTechnicianRecord?.name || "Currently assigned technician"}
                </MenuItem>
              ) : null}
              {eligibleTechnicians.map((technician) => (
                <MenuItem
                  key={technician._id}
                  value={technician._id}
                  disabled={technician.isAvailable === false || technician.isActive === false}
                >
                  {technician.name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
          </> : currentTechnicianId ? (
            <Box sx={{ p: 1.25, borderRadius: "10px", bgcolor: "background.paper", border: `1px solid ${theme.palette.divider}` }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                <Typography variant="body2" fontWeight={750}>Technician: {assignedTechnicianRecord?.name || "Assigned"}</Typography>
                {canAssignTechnician ? <Button size="small" onClick={() => setReassignOpen(true)} sx={{ textTransform: "none", fontWeight: 700 }}>Reassign</Button> : null}
              </Stack>
            </Box>
          ) : null}
          {canAssignTechnician && (technicianAllocationStage || reassignOpen) && technicianLoadError ? (
            <Alert severity="error" variant="outlined" sx={{ mt: 0.5 }}>
              Unable to load technicians: {technicianLoadError}
            </Alert>
          ) : canAssignTechnician && (technicianAllocationStage || reassignOpen) && !eligibleTechnicians.some(
            (technician) => refId(technician) !== currentTechnicianId,
          ) ? (
            <Typography variant="caption" color="text.secondary">
              No other eligible technicians are available for reassignment.
            </Typography>
          ) : null}

          {selectableStatuses.length > 0 && (!technicianAllocationStage || Boolean(cancelStatus)) && (
            workflow?.allowedActions?.canUpdateStatus ||
            workflow?.allowedActions?.canStartVisit ||
            workflow?.allowedActions?.canCompleteVisit ||
            workflow?.allowedActions?.canCancel
          ) ? <>
          <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700, mt: 0.5 }}>
            Change status
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "flex-start" }}>
 <TextField
              select
              size="small"
              fullWidth
              SelectProps={{ inputProps: { "aria-label": "Change status" } }}
              value={selectedStatus}
              onChange={(event) => {
                setSelectedStatus(event.target.value);
                setCancelReason("");
              }}
            >
              {currentStatus ? (
                <MenuItem value={currentStatus} disabled>
                  {/completed|done/i.test(currentStatusLabel) ? "Completed" : currentStatusLabel}
                </MenuItem>
              ) : null}
              {selectableStatuses.map((status) => (
                <MenuItem key={status.code} value={status.code}>
                  {status.label || humanize(status.code)}
                </MenuItem>
              ))}
            </TextField>
            <Button
              size="small"
              variant="outlined"
              onClick={async () => {
                if (selectedStatus === "ASSIGN_TECHNICIAN") {
                  if (!selectedTechnicianId) return;
                  await onAssign(group.key || group.type, selectedTechnicianId, group.type);
                  setSelectedStatus(currentStatus);
                  setReassignOpen(false);
                  return;
                }
                await onStatusUpdate(group.key || group.type, selectedStatus, group.type, cancelReason, selectedStatusIsCancellation);
              }}
              disabled={!selectedStatus || (selectedStatus === "ASSIGN_TECHNICIAN" && !selectedTechnicianId) || (selectedStatus !== "ASSIGN_TECHNICIAN" && selectedStatus === currentStatus) || statusUpdating || assigning}
              sx={{ minWidth: 112, borderRadius: "8px", textTransform: "none", fontWeight: 700, py: 0.95 }}
            >
              {assigning ? "Assigning..." : statusUpdating ? "Updating..." : "Update"}
            </Button>
          </Stack>
          {selectedStatusIsCancellation ? (
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              label="Cancellation reason"
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
            />
          ) : null}
          </> : null}
      </Stack>
    </Box>
    ) : null}
    </>
  );
};

export default function OrderDetailsDrawer({
  visit = null,
  order: directOrder = null,
  open,
  onClose,
  refresh,
  lookups = {},
  canWrite = true,
  canReadInvoices = true,
  canWriteInvoices = false,
  canReadPayments = false,
  canCreatePayments = false,
  canUpdatePayments = false,
  canReadRefunds = false,
  canUpdateRefunds = false,
  canReadTechnicians = false,
  canReadAddresses = false,
  onCancelOrder,
}) {
  const theme = useTheme();
  const { notify } = useNotifier();
  const {
    customers = EMPTY_LOOKUP,
    products = EMPTY_LOOKUP,
    timeSlots = EMPTY_LOOKUP,
    addresses = EMPTY_LOOKUP,
  } = lookups || {};

  const [fetchedDetail, setFetchedDetail] = useState(null);
  const [fetchedAddress, setFetchedAddress] = useState(null);
  const [invoiceBundle, setInvoiceBundle] = useState(null);
  const [siteVisitQuoteInput, setSiteVisitQuoteInput] = useState("");
  const [quoteRemarks, setQuoteRemarks] = useState("");
  const [savingSiteVisitQuote, setSavingSiteVisitQuote] = useState(false);
  const [technicians, setTechnicians] = useState([]);
  const [technicianLoadError, setTechnicianLoadError] = useState("");
  const [orderStatuses, setOrderStatuses] = useState([]);
  const [orderStatusError, setOrderStatusError] = useState("");
  const [statusSaveError, setStatusSaveError] = useState("");
  const [orderCancelReason, setOrderCancelReason] = useState("");
  const [selectedTechId, setSelectedTechId] = useState("");
  const [technicianMenuOpen, setTechnicianMenuOpen] = useState(false);
  const [allowTechnicianReassignment, setAllowTechnicianReassignment] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [confirmValues, setConfirmValues] = useState({
    date: todayIstDate(),
    slotKey: "",
    timeSlotId: "",
    startTime: "",
    endTime: "",
  });
  const [slots, setSlots] = useState([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const assignActionLockRef = useRef(false);
  const statusActionLockRef = useRef(false);
  const quoteSaveLockRef = useRef(false);
  const paymentRecordLockRef = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [generatingInvoice, setGeneratingInvoice] = useState(false);
  const [invoicePreviewOpen, setInvoicePreviewOpen] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [installmentAmount, setInstallmentAmount] = useState("");
  const [installmentMethod, setInstallmentMethod] = useState("");
  const [installmentReference, setInstallmentReference] = useState("");
  const [recordingPayment, setRecordingPayment] = useState(false);
  const [discountAmount, setDiscountAmount] = useState("0");
  const [savingAdjustments, setSavingAdjustments] = useState(false);
  const [savingRefundStatus, setSavingRefundStatus] = useState(false);
  const [refundStatusDraft, setRefundStatusDraft] = useState("");
  const [paymentDrawerOpen, setPaymentDrawerOpen] = useState(false);

  const targetOrderId =
    visit?.order?._id ||
    (typeof visit?.order === "string" ? visit.order : "") ||
    directOrder?._id ||
    "";

  useEffect(() => {
    if (!open || (!visit && !directOrder)) {
      setTechnicianMenuOpen(false);
      setStatusMenuOpen(false);
      return undefined;
    }
    let active = true;

    setTechnicianMenuOpen(false);
    setStatusMenuOpen(false);
    setSelectedTechId(
      visit?.technician?._id ||
        (typeof visit?.technician === "string" ? visit.technician : "") ||
        directOrder?.technicianId?._id ||
        (typeof directOrder?.technicianId === "string" ? directOrder.technicianId : "") ||
        ""
    );
    setSelectedStatus("");
    setOrderCancelReason("");
    setOrderStatusError("");
    setStatusSaveError("");
    setTechnicianLoadError("");
    setConfirmValues({
      date: getScheduleDateInput(directOrder, visit?.scheduledStart),
      slotKey: "",
      timeSlotId: "",
      startTime: "",
      endTime: "",
    });
    setFetchedDetail(null);
    setFetchedAddress(null);
    setInvoiceBundle(null);
    setLoadingDetails(true);

    const requests = [
      canReadTechnicians
        ? listTechnicians({ limit: 100 }).catch((error) => ({ data: [], requestError: error }))
        : Promise.resolve({ data: [] }),
      listOrderStatuses({ includeInactive: true }).catch((error) => ({ data: [], requestError: error })),
      targetOrderId ? getOrder(targetOrderId).catch(() => null) : Promise.resolve(null),
      canCreatePayments ? listPaymentMethods().catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
    ];

    Promise.all(requests)
      .then(async ([techRes, statusRes, orderRes, methodsRes]) => {
        if (!active) return;
        const technicianRows = Array.isArray(techRes?.data)
          ? techRes.data
          : Array.isArray(techRes?.items)
            ? techRes.items
            : [];
        setTechnicians(technicianRows);
        setTechnicianLoadError(
          techRes?.requestError
            ? techRes.requestError.message || "Unable to load technicians."
            : "",
        );
        const statuses = statusRes?.data || statusRes?.items || [];
        setOrderStatuses(statuses);
        setOrderStatusError(
          statusRes?.requestError
            ? statusRes.requestError.message || "Unable to load order statuses."
            : statuses.length
              ? ""
              : "No order statuses are configured in the backend.",
        );
        setPaymentMethods(methodsRes?.data || methodsRes || []);
        const raw = orderRes?.data || null;
        setFetchedDetail(raw);
        const resolvedOrder = raw?.order || raw;
        setConfirmValues({
          date: getScheduleDateInput(resolvedOrder, visit?.scheduledStart),
          slotKey: "",
          timeSlotId: "",
          startTime: "",
          endTime: "",
        });
        setSelectedStatus("");
        if (resolvedOrder?.technicianId && !visit?.technician) {
          setSelectedTechId(refId(resolvedOrder.technicianId));
        }
        const hasSiteVisitFlow = resolvedOrder?.workflow?.flow === "SITE_VISIT";
        const hasSavedQuote = Boolean(resolvedOrder?.workflow?.siteVisitQuote?.approved);
        if (targetOrderId && canReadInvoices && (!hasSiteVisitFlow || hasSavedQuote)) {
          let invoiceRes = await getOrderInvoice(targetOrderId, {
            includePayments: canReadPayments,
          }).catch(() => null);
          const paymentStatus = String(resolvedOrder?.paymentStatus || "").toUpperCase();
          if (active && paymentStatus === "PAID" && !invoiceRes?.data?.invoice) {
            const generated = await generateOrderInvoice(targetOrderId, resolvedOrder).catch(() => null);
            if (generated?.data?.invoice) {
              invoiceRes = generated;
            }
          }
          if (active && invoiceRes?.data) setInvoiceBundle(invoiceRes.data);
        }
      })
      .finally(() => {
        if (active) setLoadingDetails(false);
      });

    return () => {
      active = false;
    };
  }, [open, visit, directOrder, targetOrderId, canReadInvoices, canReadPayments, canCreatePayments, canReadTechnicians]);

  const order = useMemo(() => {
    const rawOrder = fetchedDetail?.order || fetchedDetail || directOrder || visit?.order || visit?.subscription || {};
    return rawOrder || {};
  }, [fetchedDetail, directOrder, visit]);
  const reloadWorkflowData = async (id) => {
    const response = await getOrder(id);
    const refreshedOrder = response?.data?.order || response?.data || response;
    if (!refreshedOrder?._id) {
      throw new Error("The updated order workflow was not returned.");
    }
    setFetchedDetail(refreshedOrder);
    return refreshedOrder;
  };

  const addressId = useMemo(
    () => refId(visit?.address || order?.address || order?.addressId),
    [visit?.address, order?.address, order?.addressId],
  );

  useEffect(() => {
    const rawAddress = visit?.address || order?.address || order?.addressId;
    if (!open || !addressId || !canReadAddresses || (rawAddress && typeof rawAddress === "object")) {
      setFetchedAddress(null);
      return undefined;
    }

    let active = true;
    getAddress(addressId)
      .then((response) => {
        if (active) setFetchedAddress(response?.data || response || null);
      })
      .catch(() => {
        if (active) setFetchedAddress(null);
      });

    return () => {
      active = false;
    };
  }, [open, addressId, canReadAddresses, visit?.address, order?.address, order?.addressId]);

  useEffect(() => {
    const quotedAmount = order?.siteVisitReport?.quotedAmount;
    setSiteVisitQuoteInput(quotedAmount == null ? "" : String(quotedAmount));
    setQuoteRemarks(order?.siteVisitReport?.notes || "");
  }, [order?._id, order?.siteVisitReport?.quotedAmount, order?.siteVisitReport?.notes]);

  useEffect(() => {
    if (open && order?._id) {
      setDiscountAmount(String(order.discountAmount || 0));
    }
  }, [open, order?._id]);

  const visitsList = useMemo(() => {
    if (Array.isArray(fetchedDetail?.visits) && fetchedDetail.visits.length) return fetchedDetail.visits;
    if (visit) return [visit];
    return [];
  }, [fetchedDetail, visit]);

  const primaryVisit = visit || visitsList[0] || null;

  // Load availability for the current schedule date, excluding this order's existing booking.
  useEffect(() => {
    const product = order?.product || order?.items?.[0]?.productId;
    const productId = refId(product);
    const siteVisitGroup = order?.fulfillmentGroups?.find((group) => group.type === "SITE_VISIT");
    if (!open || !order?.workflow?.allowedActions?.canConfirmSchedule || !productId || !confirmValues.date) {
      setSlots([]);
      setSlotsError(null);
      setIsLoadingSlots(false);
      return undefined;
    }

    let isCurrent = true;
    setSlots([]);
    setSlotsError(null);
    setIsLoadingSlots(true);
    getAvailableSlots({
      date: confirmValues.date,
      productId,
      variantId: refId(order.variant || order?.items?.[0]?.variantId) || undefined,
      duration: ORDER_DURATION_MINUTES,
      addressId: refId(order.address || order.addressId) || undefined,
      visitType:
        order?.requiresSiteVisit ||
        product?.requiresSiteVisit ||
        siteVisitGroup ||
        order?.items?.some((item) => item.scheduleGroupKey === "SITE_VISIT") ||
        visit?.visitType === "SITE_VISIT"
          ? "SITE_VISIT"
          : "SERVICE",
      excludeOrderId: targetOrderId || undefined,
    })
      .then((slotRes) => {
        if (!isCurrent) return;
        const availableSlots = (slotRes.data || []).filter((slot) => slot.available);
        setSlots(availableSlots);

        const currentScheduleGroup =
          siteVisitGroup ||
          order?.fulfillmentGroups?.find((group) => group.type === "DELIVERY") ||
          order?.fulfillmentGroups?.[0];
        const currentTimeSlotId = refId(
          currentScheduleGroup?.timeSlotId ||
            order?.siteVisitTimeSlotId ||
            order?.preferredTimeSlotId ||
            order?.installationTimeSlotId,
        );
        const currentStartTime =
          currentScheduleGroup?.startTime ||
          order?.siteVisitStartTime ||
          order?.preferredStartTime ||
          order?.installationStartTime;
        const currentEndTime =
          currentScheduleGroup?.endTime ||
          order?.siteVisitEndTime ||
          order?.preferredEndTime ||
          order?.installationEndTime;
        const currentScheduleDate = getScheduleDateInput(order, visit?.scheduledStart);
        const currentSlot =
          currentScheduleDate === confirmValues.date && currentStartTime
            ? availableSlots.find(
                (slot) =>
                  slot.startTime === currentStartTime &&
                  (!currentEndTime || slot.endTime === currentEndTime) &&
                  (!currentTimeSlotId || refId(slot.timeSlotId || slot._id) === currentTimeSlotId),
              )
            : null;
        if (currentSlot) {
          setConfirmValues((current) =>
            current.slotKey
              ? current
              : {
                  ...current,
                  shift: currentSlot.shift || "General",
                  slotKey: currentSlot.slotKey,
                  timeSlotId: currentSlot.timeSlotId || currentSlot._id,
                  startTime: currentSlot.startTime,
                  endTime: currentSlot.endTime,
                },
          );
        }
      })
      .catch((err) => {
        if (isCurrent) setSlotsError(err);
      })
      .finally(() => {
        if (isCurrent) setIsLoadingSlots(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [
    open,
    order?.workflow,
    order?.requiresSiteVisit,
    order?.fulfillmentGroups,
    order?.product,
    order?.items,
    order?.variant,
    order?.address,
    order?.addressId,
    orderStatuses,
    visit?.status,
    visit?.visitType,
    visit?.scheduledStart,
    targetOrderId,
    confirmValues.date,
  ]);

  const resolvedCustomer = useMemo(() => {
    const raw = visit?.customer || order?.customer || order?.customerId;
    if (raw && typeof raw === "object" && raw.fullName) return raw;
    return customers[refId(raw)] || raw || null;
  }, [visit, order, customers]);

  const resolvedAddress = useMemo(() => {
    const raw = visit?.address || order?.address || order?.addressId;
    if (raw && typeof raw === "object" && (raw.city || raw.street || raw.doorNo)) return raw;
    return fetchedAddress || addresses[refId(raw)] || raw || null;
  }, [visit, order, addresses, fetchedAddress]);

  const orderNumber =
    order?.orderNumber ||
    visit?.order?.orderNumber ||
    visit?.subscription?.subscriptionNumber ||
    visit?.serviceNumber ||
    "â€”";

  const allFulfillmentGroups = Array.isArray(order?.fulfillmentGroups) ? order.fulfillmentGroups : [];
  const siteVisitGroup = allFulfillmentGroups.find((group) => group.type === "SITE_VISIT");
  const backendWorkflow = order?.workflow || null;
  const hasSiteVisitFlow = backendWorkflow?.flow === "SITE_VISIT";
  const fulfillmentGroups =
    order?.requiresSiteVisit || siteVisitGroup
      ? allFulfillmentGroups.filter((group) => group.type !== "DELIVERY")
      : allFulfillmentGroups;
  const hasFulfillmentGroupCards = fulfillmentGroups.length > 0;
  const scheduleGroup =
    siteVisitGroup || fulfillmentGroups.find((group) => group.type === "DELIVERY");
  const scheduleIsReady = Boolean(
    scheduleGroup?.workflow?.schedule?.isScheduled || backendWorkflow?.schedule?.isScheduled,
  );
  const scheduledDate =
    scheduleGroup?.date ||
    (hasSiteVisitFlow
      ? order?.siteVisitDate
      : order?.preferredDeliveryDate || order?.installationDate);
  const scheduledStart =
    scheduleGroup?.startTime ||
    (hasSiteVisitFlow
      ? order?.siteVisitStartTime
      : order?.preferredStartTime || order?.installationStartTime);
  const scheduledEnd =
    scheduleGroup?.endTime ||
    (hasSiteVisitFlow
      ? order?.siteVisitEndTime
      : order?.preferredEndTime || order?.installationEndTime);
  const scheduledTime =
    formatSlotTimeLabel({ startTime: scheduledStart, endTime: scheduledEnd }) ||
    "Time not assigned";
  const trackingFlow = backendWorkflow?.flow || "";
  const isInstallationStage = Boolean(backendWorkflow?.isInstallationStage);
  const workflowActions = backendWorkflow?.allowedActions || null;
  const trackingStatus = backendWorkflow?.currentStatus || "";
  const backendPaymentDisplayStatus = backendWorkflow?.payment?.displayStatus || "";
  const rawDisplayStatus = backendPaymentDisplayStatus === "REFUND PENDING"
    ? "REFUND_PENDING"
    : backendPaymentDisplayStatus === "REFUNDED"
      ? "REFUND_COMPLETED"
      : backendWorkflow?.displayStatus?.code || trackingStatus;
  const quotePending = hasSiteVisitFlow && !backendWorkflow?.siteVisitQuote?.approved && /quote/i.test(String(rawDisplayStatus));
  const visitScheduledStatus = orderStatuses.find((status) =>
    /visit.*scheduled|scheduled.*visit/i.test(`${status.code || ""} ${status.label || ""}`),
  )?.code || "VISIT_SCHEDULED";
  const displayStatus = quotePending ? visitScheduledStatus : rawDisplayStatus;
  const persistedOrderIsTerminal = Boolean(backendWorkflow?.isTerminal);
  const statusMeta = getStatusThemeMeta(
    theme,
    displayStatus,
    backendWorkflow?.displayStatus ? [...orderStatuses, backendWorkflow.displayStatus] : orderStatuses,
  );
  const StatusIcon = statusMeta.Icon;
  const orderProgress = useMemo(() => renderBackendWorkflowProgress(backendWorkflow), [backendWorkflow]);

  const items = useMemo(() => {
    if (Array.isArray(order?.items) && order.items.length > 0) {
      const orderItems = order.items.map((item, idx) => {
        const pRaw = item.productId;
        const prod =
          pRaw && typeof pRaw === "object" && (pRaw.productName || pRaw.name)
            ? pRaw
            : products[refId(pRaw)] || visit?.product;

        const title =
          prod?.productName ||
          prod?.name ||
          (order?.requiresSiteVisit ? "Site Inspection Product" : "Product Order");

        return {
          id: item._id || idx,
          productId: item.productId || null,
          variantId: item.variantId || null,
          hsnSac: item.hsnSac || prod?.hsnSac || "",
          title,
          imageUrl: prod?.imageUrl || null,
          code: prod?.productCode || `ITEM-${idx + 1}`,
          quantity: item.quantity || 1,
          unitPrice: item.unitPrice ?? item.totalAmount ?? 0,
          totalPrice: item.totalAmount ?? item.unitPrice ?? 0,
          taxAmount: item.taxAmount ?? 0,
          taxableAmount: item.taxableAmount,
          cgstRate: item.cgstRate,
          sgstRate: item.sgstRate,
          cgstAmount: item.cgstAmount,
          sgstAmount: item.sgstAmount,
          lineTotal: item.totalAmount,
          pricePending: Boolean(item.pricePending),
          scheduleGroupKey: item.scheduleGroupKey,
          requiresSiteVisit: Boolean(prod?.requiresSiteVisit || item.scheduleGroupKey === "SITE_VISIT"),
          variantSkillIds: Array.isArray(item.variantId?.skillIds)
            ? item.variantId.skillIds.map(refId).filter(Boolean)
            : [],
        };
      });
      return orderItems;
    }

    const pRaw = order?.product || visit?.product;
    const prod =
      pRaw && typeof pRaw === "object" && (pRaw.productName || pRaw.name)
        ? pRaw
        : products[refId(pRaw)] || pRaw;

    const fallbackTitle =
      prod?.productName ||
      prod?.name ||
      (primaryVisit?.visitType === "SITE_VISIT" ? "Site Inspection & Measurement" : "Product / Service");

    return [
      {
        id: primaryVisit?._id || order?._id || "primary-item",
        title: fallbackTitle,
        imageUrl: prod?.imageUrl || null,
        code: prod?.productCode || orderNumber,
        quantity: order?.quantity || 1,
        unitPrice: order?.unitPrice ?? order?.subtotal ?? order?.totalAmount ?? 0,
        totalPrice: order?.totalAmount ?? order?.unitPrice ?? 0,
        taxAmount: order?.taxAmount ?? 0,
        pricePending: Boolean(order?.requiresSiteVisit && !order?.totalAmount),
        requiresSiteVisit: Boolean(prod?.requiresSiteVisit || order?.requiresSiteVisit),
      },
    ];
  }, [order, products, visit, primaryVisit, orderNumber, hasFulfillmentGroupCards]);

  const hasSiteVisitProduct = items.some((item) => item.requiresSiteVisit);
  const scheduledDateValue =
    primaryVisit?.scheduledStart ||
    order?.installationDate ||
    order?.preferredDeliveryDate ||
    order?.siteVisitDate ||
    order?.fulfillmentGroups?.[0]?.date ||
    null;

  const totalItemCount = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
  const subtotal = Number(order?.subtotal ?? order?.unitPrice ?? 0);
  const taxAmount = Number(
    order?.taxAmount ?? (Number(order?.cgstAmount || 0) + Number(order?.sgstAmount || 0))
  );
  const itemTaxAmount = items.reduce(
    (sum, item) => sum + Number(item.cgstAmount || 0) + Number(item.sgstAmount || 0),
    0,
  );
  const finalizedTaxAmount = taxAmount || itemTaxAmount;
  const totalAmount = Number(order?.totalAmount ?? subtotal + taxAmount);
  const discountValue = Number(discountAmount) || 0;
  const adjustmentsDirty = discountValue !== Number(order?.discountAmount || 0);
  const adjustedTotal = Number(backendWorkflow?.payment?.payableTotal || 0);
  // The backend marks this only after a positive quotation has been saved.
  // Keep the decision based on the status flag because quote amounts may be
  // redacted for users without quotation-value permission.
  const hasSavedSiteVisitQuote = Boolean(backendWorkflow?.siteVisitQuote?.approved);
  const isPaidOrder = String(order?.paymentStatus || "").toUpperCase() === "PAID";
  const canPreviewInvoice = isPaidOrder && (!hasSiteVisitFlow || hasSavedSiteVisitQuote);
  const canEnterSiteVisitQuote = Boolean(workflowActions?.canManageQuote && targetOrderId);
  const isSiteVisitQuoteStage = Boolean(
    hasSiteVisitFlow && canEnterSiteVisitQuote && !hasSavedSiteVisitQuote,
  );
  const isCancelledOrder = Boolean(backendWorkflow?.isCancelled);
  const cancellationDate = useMemo(() => {
    if (!isCancelledOrder) return null;

    const cancellationHistory = [
      ...(Array.isArray(order?.statusHistory) ? order.statusHistory : []),
      ...(Array.isArray(order?.fulfillmentGroups)
        ? order.fulfillmentGroups.flatMap((group) => group?.statusHistory || [])
        : []),
    ]
      .filter((entry) => String(entry?.status || "").toUpperCase() === "CANCELLED" && entry?.changedAt)
      .sort((left, right) => new Date(right.changedAt) - new Date(left.changedAt));

    return cancellationHistory[0]?.changedAt || backendWorkflow?.currentStep?.date || order?.updatedAt;
  }, [backendWorkflow?.currentStep?.date, isCancelledOrder, order]);
  const showOrderActions =
    !isSiteVisitQuoteStage &&
    !persistedOrderIsTerminal &&
    !hasFulfillmentGroupCards &&
    Boolean(targetOrderId && (
      workflowActions?.canUpdateStatus ||
      workflowActions?.canAssignTechnician ||
      workflowActions?.canCancel
    ));
  const hasPendingSiteVisitQuote = Boolean(backendWorkflow?.siteVisitQuote?.pending);
  const invoiceObj = invoiceBundle?.invoice || null;
  const payments = invoiceBundle?.payments || order?.payments || [];
  const paidAmount = Number(backendWorkflow?.payment?.paidAmount || 0);
  const showPaymentSummary = Boolean(
    canReadPayments &&
    !isSiteVisitQuoteStage &&
    targetOrderId &&
    (
      workflowActions?.canPay ||
      workflowActions?.canManagePayment ||
      workflowActions?.canRefund ||
      paidAmount > 0 ||
      payments.length > 0
    )
  );
  const isFullyPaid = Boolean(backendWorkflow?.payment?.isSettled);
  const visibleStatuses = (backendWorkflow?.allowedNextSteps || []).filter(
    (status) => status.selectorVisible !== false,
  );
  const currentWorkflowStatus =
    backendWorkflow?.currentStatus || order?.status || "";
  const isOnHoldStatus = /hold/i.test(`${currentWorkflowStatus} ${backendWorkflow?.currentStep?.label || ""}`);
  const isCancellationStatus = (status) =>
    /cancel/i.test(`${status?.code || ""} ${status?.label || ""}`);
  const isConfirmOrderStatus = (status) =>
    /confirm/i.test(`${status?.code || ""} ${status?.label || ""}`);
  const nextStatusOptions = isOnHoldStatus
    ? visibleStatuses.filter((status) => isConfirmOrderStatus(status) || isCancellationStatus(status))
    : visibleStatuses.filter((status, index, statuses) => {
        const isCompleted = /completed|done/i.test(`${status?.code || ""} ${status?.label || ""}`);
        const isInProgress = /in[_ -]?progress/i.test(`${currentWorkflowStatus} ${backendWorkflow?.currentStep?.label || ""}`);
        return isCancellationStatus(status) || (!isCompleted && index === statuses.findIndex((candidate) => !isCancellationStatus(candidate))) || (isCompleted && isInProgress);
      });
  const currentWorkflowStatusLabel =
    (/completed|done/i.test(`${currentWorkflowStatus} ${backendWorkflow?.currentStep?.label || ""}`) ? "Done" : null) ||
    backendWorkflow?.currentStep?.label ||
    orderStatuses.find((status) => status.code === currentWorkflowStatus)?.flowLabels?.[hasSiteVisitFlow ? "SITE_VISIT" : "ORDER"] ||
    orderStatuses.find((status) => status.code === currentWorkflowStatus)?.label ||
    humanize(currentWorkflowStatus);
  const balanceDue = Number(backendWorkflow?.payment?.balanceDue || 0);
  const maximumDiscount = Math.max(0, Math.round((balanceDue + Number.EPSILON) * 100) / 100);
  const paymentSummaryAction = balanceDue > 0 ? "Manage Payments" : "View Details";
  const resolvedPaymentStatus = backendWorkflow?.payment?.status || "";
  const refundStatus = String(backendWorkflow?.payment?.refundStatus || "").toUpperCase();
  useEffect(() => {
    setRefundStatusDraft(refundStatus);
  }, [refundStatus]);
  const displayPaymentStatus = backendWorkflow?.payment?.displayStatus || resolvedPaymentStatus;
  const showRefundStatus = Boolean(canReadRefunds && backendWorkflow?.payment?.hasRefund);
  const canRefund = Boolean(canReadRefunds && canUpdateRefunds && workflowActions?.canRefund);
  const steps = orderProgress?.steps || [];
  const isCancelled = Boolean(orderProgress?.isCancelled);
  const progressPercent = orderProgress?.progressPercent;
  const canCollectPayment = Boolean(canReadPayments && canCreatePayments && workflowActions?.canPay);
  const canAdjustPayment = Boolean(canReadPayments && canUpdatePayments && workflowActions?.canManagePayment && targetOrderId);
  const assignedTechnician =
    visit?.technician ||
    order?.technicianId ||
    allFulfillmentGroups.find((group) => group.technicianId)?.technicianId;
  const hasAssignedTechnician = Boolean(refId(assignedTechnician));
  const assignedTechnicianRecord = typeof assignedTechnician === "object"
    ? assignedTechnician
    : technicians.find((technician) => String(technician._id) === refId(assignedTechnician));
  const isTechnicianAssignmentStage = Boolean(backendWorkflow?.isTechnicianAssignmentStage);
  const cancelStatus = workflowActions?.canCancel
    ? workflowActions.cancelStatus
    : null;
  const selectedStatusIsCancellation = Boolean(
    cancelStatus && selectedStatus === cancelStatus,
  );
  const showWorkflowStatusAction = Boolean(
    !isSiteVisitQuoteStage &&
    (!isTechnicianAssignmentStage || workflowActions?.canCancel) &&
    (workflowActions?.canUpdateStatus || workflowActions?.canCancel) &&
    targetOrderId &&
    nextStatusOptions.length > 0,
  );
  const canAssignCurrentTechnician = Boolean(workflowActions?.canAssignTechnician);
  const canReassignTechnician = Boolean(hasAssignedTechnician && canAssignCurrentTechnician);
  useEffect(() => {
    if (!canAssignCurrentTechnician) setAllowTechnicianReassignment(false);
  }, [canAssignCurrentTechnician]);
  const showQuantityColumn = items.some((item) => !item.requiresSiteVisit);

  const handleRecordPayment = async () => {
    if (recordingPayment || paymentRecordLockRef.current) return;
    const enteredAmount = Number(installmentAmount);
    const receivedAmount = Math.round((enteredAmount + Number.EPSILON) * 100) / 100;
    if (!targetOrderId || !installmentMethod) return;
    if (!Number.isFinite(enteredAmount) || receivedAmount <= 0 || receivedAmount > balanceDue) {
      notify({
        severity: "error",
        message: `Payment must be greater than zero and cannot exceed ${formatCurrency(balanceDue)}.`,
      });
      return;
    }
    paymentRecordLockRef.current = true;
    try {
      setRecordingPayment(true);
      await recordOrderPayment(targetOrderId, {
        paymentMethod: installmentMethod,
        amount: receivedAmount,
        transactionReference: installmentReference.trim() || undefined,
      });
      let refreshWarning = "";
      try {
        const orderResponse = await getOrder(targetOrderId);
        const refreshedOrder = orderResponse?.data?.order || orderResponse?.data || orderResponse;
        if (!refreshedOrder?._id) throw new Error("The updated order was not returned.");
        setFetchedDetail((previous) =>
          previous?.order
            ? { ...previous, order: refreshedOrder }
            : refreshedOrder,
        );
        if (refreshedOrder.status) setSelectedStatus(refreshedOrder.status);
        const paymentStatus = String(refreshedOrder.paymentStatus || "").toUpperCase();
        if (paymentStatus === "PAID") {
          try {
            await generateOrderInvoice(targetOrderId, refreshedOrder);
          } catch (error) {
            refreshWarning = `${refreshWarning}${refreshWarning ? " " : ""}Invoice could not be generated: ${error?.message || "request failed"}.`;
          }
        }
      } catch (error) {
        refreshWarning = `Order status could not be refreshed: ${error?.message || "request failed"}.`;
      }
      try {
        const invoiceResponse = await getOrderInvoice(targetOrderId, { includePayments: canReadPayments });
        setInvoiceBundle(invoiceResponse?.data || invoiceResponse);
      } catch (error) {
        refreshWarning = `${refreshWarning}${refreshWarning ? " " : ""}Payment history could not be refreshed: ${error?.message || "request failed"}.`;
      }
      setInstallmentAmount("");
      setInstallmentReference("");
      notify(
        refreshWarning ? `Payment recorded. ${refreshWarning}` : "Payment recorded successfully.",
        refreshWarning ? "warning" : "success",
      );
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Unable to record payment.", "error");
    } finally {
      paymentRecordLockRef.current = false;
      setRecordingPayment(false);
    }
  };

  const handleSaveAdjustments = async () => {
    if (!targetOrderId) return;
    if (savingAdjustments || !canAdjustPayment) return;
    if (!Number.isFinite(discountValue) || discountValue < 0 || discountValue > maximumDiscount) {
      notify(`Discount cannot exceed the remaining payable balance of ${formatCurrency(maximumDiscount)}.`, "error");
      return;
    }
    try {
      setSavingAdjustments(true);
      await updateOrderPaymentAdjustments(targetOrderId, {
        discountAmount: discountValue,
      });
      await reloadWorkflowData(targetOrderId);
      notify("Payment adjustments saved successfully.", "success");
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Unable to save payment adjustments.", "error");
    } finally {
      setSavingAdjustments(false);
    }
  };

  const handleRefundStatusChange = async (event) => {
    const nextRefundStatus = event.target.value;
    if (event.currentTarget?.tagName !== "BUTTON") {
      setRefundStatusDraft(nextRefundStatus);
      return;
    }
    if (!targetOrderId || !canRefund || savingRefundStatus || !refundStatusDraft || refundStatusDraft === refundStatus) return;
    try {
      setSavingRefundStatus(true);
      await updateOrder(targetOrderId, { refundStatus: refundStatusDraft });
      await reloadWorkflowData(targetOrderId);
      await createAuditLog({
        entity: "Order",
        entityId: targetOrderId,
        action: "UPDATE",
        before: { refundStatus },
        after: { refundStatus: refundStatusDraft, action: "REFUND_STATUS_UPDATED" },
      }).catch(() => {});
      notify("Refund status updated.", "success");
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Unable to update refund status.", "error");
    } finally {
      setSavingRefundStatus(false);
    }
  };

  const handleSaveSiteVisitQuote = async () => {
    if (savingSiteVisitQuote || quoteSaveLockRef.current) return;
    const quotedAmount = Number(siteVisitQuoteInput);
    if (!canEnterSiteVisitQuote) {
      notify("A site-visit quote is not available at this workflow step.", "error");
      return;
    }
    if (!targetOrderId || !Number.isFinite(quotedAmount) || quotedAmount <= 0) {
      notify("Enter a quote amount greater than zero.", "error");
      return;
    }

    quoteSaveLockRef.current = true;
    try {
      setSavingSiteVisitQuote(true);
      const response = await updateOrderSiteVisitQuote(targetOrderId, {
        quotedAmount,
        discountAmount: Number(discountAmount) || 0,
        remarks: quoteRemarks.trim() || undefined,
      });
      const updatedOrder = await reloadWorkflowData(targetOrderId);
      setSelectedStatus("");
      setInvoiceBundle(null);
      setSiteVisitQuoteInput(String(updatedOrder.siteVisitReport?.quotedAmount ?? quotedAmount));
      notify("Site-visit quote saved.", "success");
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Unable to save site-visit quote.", "error");
    } finally {
      quoteSaveLockRef.current = false;
      setSavingSiteVisitQuote(false);
    }
  };

  const handleAssignTechnician = async () => {
    if (
      !canAssignCurrentTechnician ||
      !selectedTechId ||
      assigning ||
      assignActionLockRef.current ||
      statusUpdating ||
      statusActionLockRef.current
    ) return;
    setTechnicianMenuOpen(false);
    assignActionLockRef.current = true;
    try {
      setAssigning(true);
      if (visit?._id && !targetOrderId) {
        await allocateVisit(visit._id, { technicianId: selectedTechId });
      } else if (targetOrderId) {
        await assignOrderTechnician(targetOrderId, {
          technicianId: selectedTechId,
          expectedVersion: backendWorkflow?.version,
        });
        await reloadWorkflowData(targetOrderId);
      }
      setAllowTechnicianReassignment(false);
      notify("Technician assigned successfully.", "success");
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Failed to assign technician.", "error");
    } finally {
      assignActionLockRef.current = false;
      setAssigning(false);
    }
  };

  const handleFulfillmentGroupUpdate = async (groupKey, payload, actionLabel, groupType) => {
    if (!targetOrderId || !groupKey) return;
    const updatesTechnician = Boolean(payload.technicianId);
    const updatesStatus = Boolean(payload.status);
    const workflowActionInProgress =
      assigning ||
      statusUpdating ||
      assignActionLockRef.current ||
      statusActionLockRef.current;
    if (
      (updatesTechnician || updatesStatus) &&
      workflowActionInProgress
    ) return;
    if (updatesTechnician) assignActionLockRef.current = true;
    if (updatesStatus) statusActionLockRef.current = true;
    try {
      if (updatesTechnician) setAssigning(true);
      if (updatesStatus) setStatusUpdating(true);
      await updateOrderFulfillmentGroup(targetOrderId, groupKey, {
        ...payload,
        expectedVersion: backendWorkflow?.version,
      }, groupType);
      await reloadWorkflowData(targetOrderId);
      notify(`${actionLabel} successfully.`, "success");
      refresh?.();
    } catch (error) {
      notify(
        error?.response?.data?.message || error?.message || `Failed to ${actionLabel.toLowerCase()}.`,
        "error",
      );
    } finally {
      if (updatesTechnician) {
        assignActionLockRef.current = false;
        setAssigning(false);
      }
      if (updatesStatus) {
        statusActionLockRef.current = false;
        setStatusUpdating(false);
      }
    }
  };

  const handleAssignFulfillmentGroup = (groupKey, technicianId, groupType) =>
    handleFulfillmentGroupUpdate(groupKey, { technicianId }, "Technician assigned", groupType);

  const handleUpdateFulfillmentGroupStatus = (groupKey, status, groupType, reason, isCancellation) => {
    const trimmedReason = reason?.trim();
    return handleFulfillmentGroupUpdate(
      groupKey,
      {
        status,
        ...(isCancellation && trimmedReason
          ? { reason: trimmedReason, note: trimmedReason }
          : {}),
      },
      isCancellation ? "Fulfillment cancelled" : "Fulfillment status updated",
      groupType,
    );
  };

  const handleStatusUpdate = async () => {
    const targetId = order?._id || targetOrderId;
    if (
      !targetId ||
      !selectedStatus ||
      statusUpdating ||
      statusActionLockRef.current ||
      assigning ||
      assignActionLockRef.current
    ) return;
    setStatusMenuOpen(false);
    statusActionLockRef.current = true;
    try {
      setStatusUpdating(true);
      setStatusSaveError("");
      await patchOrderStatus(targetId, {
        status: selectedStatus,
        ...(selectedStatusIsCancellation && orderCancelReason.trim()
          ? { cancelReason: orderCancelReason.trim() }
          : {}),
        expectedVersion: backendWorkflow?.version,
      });
      await reloadWorkflowData(targetId);
      setSelectedStatus("");
      setOrderCancelReason("");
      notify(
        selectedStatusIsCancellation ? "Order cancelled." : "Order status updated.",
        "success",
      );
      refresh?.();
    } catch (error) {
      const message =
        error?.response?.data?.message || error?.message || "Failed to update order status.";
      setStatusSaveError(message);
      notify(message, "error");
    } finally {
      statusActionLockRef.current = false;
      setStatusUpdating(false);
    }
  };

  const handleConfirmOrder = async () => {
    const targetId = order?._id || targetOrderId;
    if (confirming || !targetId || !confirmValues.slotKey || !confirmValues.timeSlotId || !confirmValues.startTime || !confirmValues.endTime) return;
    try {
      setConfirming(true);
      const { slotKey, ...schedule } = confirmValues;
      await confirmOrder(targetId, { ...schedule, expectedVersion: backendWorkflow?.version });
      await reloadWorkflowData(targetId);
      notify({ severity: "success", message: COMMON.SUCCESS });
      refresh?.();
    } catch (error) {
      notify({ severity: "error", message: error?.message || "Failed to confirm order." });
    } finally {
      setConfirming(false);
    }
  };

  const handleGenerateInvoice = async () => {
    const targetId = order?._id || targetOrderId;
    if (!targetId) return;
    try {
      setGeneratingInvoice(true);
      const result = await generateOrderInvoice(targetId, order);
      setInvoiceBundle(
        result?.data?.invoice
          ? result.data
          : { invoice: result?.data || null, payments: [] }
      );
      notify("Invoice is ready.", "success");
    } catch (error) {
      notify(error?.message || "Unable to generate invoice.", "error");
    } finally {
      setGeneratingInvoice(false);
    }
  };

  if (!visit && !directOrder) return null;

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        anchor="right"
        slotProps={{
          backdrop: {
            sx: {
              backdropFilter: "blur(5px)",
              backgroundColor: alpha(theme.palette.common.black, 0.42),
            },
          },
        }}
        PaperProps={{
          sx: {
            width: { xs: "100%", sm: 760, md: 880 },
            maxWidth: "100vw",
            height: "100%",
            borderRadius: { xs: 0, sm: "16px 0 0 16px" },
            bgcolor: "background.paper",
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: theme.palette.shadows?.card || "0 20px 56px rgba(0, 0, 0, 0.16)",
            overflow: "hidden",
            overflowY: "auto",
          },
        }}
      >
        {/* Top Drawer Close Bar */}
        <Box
          sx={{
            px: { xs: 2.5, sm: 4 },
            pt: 2.25,
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
          }}
        >
          <IconButton
            onClick={onClose}
            size="small"
            aria-label="Close order tracking"
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.08),
              color: "text.secondary",
              transition: "transform 180ms ease, background-color 180ms ease, color 180ms ease",
              "&:hover": {
                transform: "rotate(90deg)",
                bgcolor: alpha(theme.palette.primary.main, 0.16),
                color: "primary.main",
              },
            }}
          >
            <Close fontSize="small" />
          </IconButton>
        </Box>

        <Box sx={{ px: { xs: 2.5, sm: 4.5 }, pb: 4 }}>
          <Box sx={{ textAlign: "left", mb: 3.25 }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "text.primary",
              }}
            >
              Order Tracking
            </Typography>
          </Box>

          {/* Order Details Header + Invoice Preview CTA */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.5,
              mb: 2,
            }}
          >
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Typography variant="h6" sx={{ fontWeight: 750, color: "text.primary" }}>
                Order Details
              </Typography>
              {loadingDetails ? <CircularProgress size={16} /> : null}
            </Stack>

            <Stack direction="row" spacing={1} alignItems="center">
              {canWrite && onCancelOrder && workflowActions?.canCancel ? (
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => onCancelOrder(order)}
                  sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 700 }}
                >
                  {ORDERS.CANCEL}
                </Button>
              ) : null}
              {canPreviewInvoice ? (
                <Button
                  variant="contained"
                  startIcon={<VisibilityOutlined />}
                  onClick={() => setInvoicePreviewOpen(true)}
                  sx={{
                    borderRadius: "10px",
                    px: 2.5,
                    py: 0.95,
                    fontWeight: 700,
                    textTransform: "none",
                    background: theme.palette.gradients?.brand || theme.palette.primary.main,
                    boxShadow: `0 6px 18px ${alpha(theme.palette.primary.main, 0.28)}`,
                    transition: "transform 180ms ease, box-shadow 180ms ease",
                    "&:hover": {
                      transform: "translateY(-1px)",
                      boxShadow: `0 10px 24px ${alpha(theme.palette.primary.main, 0.36)}`,
                    },
                  }}
                >
                  Preview Invoice
                </Button>
              ) : null}
            </Stack>
          </Box>

          {/* Essential order summary */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" },
              gap: { xs: 2, sm: 3 },
              py: { xs: 2, sm: 2.5 },
              px: { xs: 0, sm: 0.5 },
              borderTop: `1px solid ${theme.palette.divider}`,
              borderBottom: `1px solid ${theme.palette.divider}`,
              mb: 3.5,
            }}
          >
            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                Order Number
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }}>
                #{orderNumber}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                Order Placed
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }}>
                {formatShortDate(order?.createdAt || primaryVisit?.createdAt)}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                Item count
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }}>
                {totalItemCount} {totalItemCount === 1 ? "item" : "items"}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                Status
              </Typography>
              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 0.75 }}>
                <StatusIcon sx={{ fontSize: 17, mt: 0.15, flexShrink: 0, color: statusMeta.color }} />
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 750, lineHeight: 1.35, color: statusMeta.color }}>
                    {statusMeta.label}
                  </Typography>
                  {isCancelledOrder && cancellationDate ? (
                    <Typography variant="caption" sx={{ display: "block", mt: 0.35, color: "text.secondary", lineHeight: 1.35 }}>
                      Cancelled on {formatShortDate(cancellationDate)}
                    </Typography>
                  ) : null}
                </Box>
              </Box>
            </Box>
          </Box>

          <Box sx={{ display: "flex", flexDirection: "column" }}>
            <Box sx={{ order: 2 }}>
              {/* Order Tracking Stepper Section */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 1,
                  mb: 1.5,
                }}
              >
            <Typography variant="h6" sx={{ fontWeight: 750, color: "text.primary" }}>
              Order Tracking
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: 600 }}>
              Order ID: <Box component="span" sx={{ color: "primary.main", fontWeight: 750 }}>#{orderNumber}</Box>
            </Typography>
          </Box>

              {hasFulfillmentGroupCards ? (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr)",
                gap: 2,
                mb: 3.5,
              }}
            >
              {fulfillmentGroups.map((group) => (
                <FulfillmentGroupCard
                  key={group.key || group.type}
                  order={order}
                  group={group}
                  items={items}
                  technicians={technicians}
                  orderStatuses={orderStatuses}
                  orderStatusError={orderStatusError}
                  technicianLoadError={technicianLoadError}
                  isCancelledOrder={isCancelledOrder}
                  assigning={assigning}
                  statusUpdating={statusUpdating}
                  onAssign={handleAssignFulfillmentGroup}
                  onStatusUpdate={handleUpdateFulfillmentGroupStatus}
                />
              ))}
            </Box>
          ) : (
          <Box
            sx={{
              p: { xs: 2.25, sm: 3.25 },
              mb: 3.5,
              borderRadius: "14px",
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: theme.palette.surface?.subtle || "background.default",
              overflowX: "auto",
            }}
          >
            <Box
              sx={{
                position: "relative",
                px: { xs: 0, sm: 3 },
                minWidth: { xs: hasSiteVisitFlow ? 760 : 620, sm: 0 },
              }}
            >
              <Box
                sx={{
                  display: hasSiteVisitFlow ? "block" : { xs: "none", sm: "block" },
                  position: "absolute",
                  top: 16,
                  left: `calc(${50 / steps.length}% + 12px)`,
                  right: `calc(${50 / steps.length}% + 12px)`,
                  height: 3,
                  borderRadius: 99,
                  bgcolor: isCancelled ? theme.palette.error.main : theme.palette.divider,
                  zIndex: 0,
                }}
              >
                <Box
                  sx={{
                    height: "100%",
                    width: `${progressPercent}%`,
                    borderRadius: 99,
                    bgcolor: isCancelled ? theme.palette.error.main : theme.palette.primary.main,
                    transition: "width 500ms cubic-bezier(0.4, 0, 0.2, 1)",
                  }}
                />
              </Box>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${steps.length}, minmax(88px, 1fr))`,
                  gap: 2,
                  position: "relative",
                  zIndex: 1,
                }}
              >
                {steps.map((step) => {
                  const isDoneOrActive = step.isCompleted || step.isCurrent;
                  const isCurrent = step.isCurrent;
                  const StepIcon = step.Icon;
                  const nodeBg = isCancelled
                    ? theme.palette.error.main
                    : isDoneOrActive
                      ? theme.palette.primary.main
                      : theme.palette.background.paper;
                  const nodeBorder = isCancelled
                    ? theme.palette.error.main
                    : isDoneOrActive
                      ? theme.palette.primary.main
                      : theme.palette.divider;

                  return (
                    <Box
                      key={step.key}
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center",
                          transition: "transform 200ms ease",
                          "&:hover": { transform: "translateY(-2px)" },
                        }}
                      >
                        <Box
                          sx={{
                            width: 34,
                            height: 34,
                            borderRadius: "50%",
                            display: "grid",
                            placeItems: "center",
                            bgcolor: nodeBg,
                            color: isCancelled
                              ? theme.palette.error.contrastText
                              : isDoneOrActive
                                ? theme.palette.primary.contrastText
                                : "text.secondary",
                            border: `2px solid ${nodeBorder}`,
                            boxShadow: isCurrent
                              ? `0 0 0 4px ${alpha(
                                  isCancelled && isCurrent ? theme.palette.error.main : theme.palette.primary.main,
                                  0.18
                                )}`
                              : "none",
                            fontWeight: 800,
                            fontSize: "0.82rem",
                            mb: 1.25,
                            transition: "all 250ms ease",
                          }}
                        >
                          {isDoneOrActive && !isCurrent ? (
                            <CheckOutlined sx={{ fontSize: 17 }} />
                          ) : isCurrent ? (
                            <StepIcon sx={{ fontSize: 17 }} />
                          ) : (
                            step.stepNumber
                          )}
                        </Box>

                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: isDoneOrActive ? 750 : 600,
                            color: isCancelled
                              ? "error.main"
                              : isDoneOrActive
                                ? "primary.main"
                                : "text.secondary",
                            lineHeight: 1.3,
                          }}
                        >
                          {step.label}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ color: "text.secondary", mt: 0.35, fontSize: "0.74rem" }}
                        >
                          {step.dateLabel || (step.date ? formatShortDate(step.date) : "Pending")}
                        </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          </Box>
              )}
            </Box>
            <Box sx={{ order: 1 }}>

          <Box
            sx={{
              mb: 3,
              borderRadius: "14px",
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: theme.palette.surface?.subtle || "background.default",
              overflow: "hidden",
            }}
          >
            <Box sx={{ px: 2.5, py: 1.75, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 750, color: "text.primary" }}>
                Customer details
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small" aria-label="Customer and service address">
                <TableBody>
                  {[
                    ["Customer", resolvedCustomer?.fullName || "Customer"],
                    ["Phone", resolvedCustomer?.mobile || resolvedCustomer?.phone || "Not provided"],
                    ["Service address", formatAddress(resolvedAddress)],
                  ].map(([label, value]) => (
                    <TableRow key={label} sx={{ "&:last-child td, &:last-child th": { borderBottom: 0 } }}>
                      <TableCell
                        component="th"
                        scope="row"
                        sx={{
                          width: { xs: 120, sm: 180 },
                          py: 1.5,
                          px: 2.5,
                          color: "text.secondary",
                          fontWeight: 700,
                          verticalAlign: "top",
                        }}
                      >
                        {label}
                      </TableCell>
                      <TableCell
                        sx={{
                          py: 1.5,
                          px: 2.5,
                          color: "text.primary",
                          fontWeight: label === "Customer" ? 700 : 500,
                          wordBreak: "break-word",
                        }}
                      >
                        {value}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          {/* Items from the Order Table */}
          <Typography variant="h6" sx={{ fontWeight: 750, color: "text.primary", mb: 1.5 }}>
            Items from the order
          </Typography>

          <Box
            sx={{
              borderRadius: "14px",
              border: `1px solid ${theme.palette.divider}`,
              overflow: "hidden",
              mb: 3,
            }}
          >
            <Box
              sx={{
                display: { xs: "none", sm: "grid" },
                gridTemplateColumns: showQuantityColumn
                  ? "minmax(0, 2.4fr) 0.8fr 1fr"
                  : "minmax(0, 2.4fr) 1fr",
                gap: 2,
                px: 2.5,
                py: 1.4,
                bgcolor: theme.palette.surface?.subtle || "background.default",
                borderBottom: `1px solid ${theme.palette.divider}`,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary" }}>
                Product / Service
              </Typography>
              {showQuantityColumn ? (
                <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", textAlign: "center" }}>
                  Quantity
                </Typography>
              ) : null}
              <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", textAlign: "right" }}>
                Price
              </Typography>
            </Box>

            {items.map((item, idx) => {
              const visual = getProductVisual(item.title, theme, item.imageUrl);
              const ProductIcon = visual.Icon;
              return (
                <Box
                  key={item.id}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: showQuantityColumn
                      ? { xs: "1fr", sm: "minmax(0, 2.4fr) 0.8fr 1fr" }
                      : { xs: "1fr", sm: "minmax(0, 2.4fr) 1fr" },
                    gap: 2,
                    alignItems: "center",
                    px: 2.5,
                    py: 2,
                    borderBottom: idx < items.length - 1 ? `1px solid ${theme.palette.divider}` : "none",
                    transition: "background-color 160ms ease",
                    "&:hover": {
                      bgcolor: alpha(theme.palette.primary.main, 0.04),
                    },
                  }}
                >
                  <Stack direction="row" spacing={1.75} alignItems="center">
                    <Box
                      sx={{
                        width: 54,
                        height: 54,
                        borderRadius: "10px",
                        overflow: "hidden",
                        flexShrink: 0,
                        bgcolor: visual.bg,
                        border: `1px solid ${theme.palette.divider}`,
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      {visual.image ? (
                        <Box
                          component="img"
                          src={visual.image}
                          alt={item.title}
                          onError={(event) => handleProductImageError(event, visual.fallbackImage)}
                          sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <ProductIcon sx={{ color: visual.accent, fontSize: 26 }} />
                      )}
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }} noWrap>
                        {item.title}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "text.secondary" }}>
                        Code: {item.code}
                      </Typography>
                    </Box>
                  </Stack>

                  {showQuantityColumn ? (
                    <Box sx={{ display: "flex", justifyContent: { xs: "flex-start", sm: "center" } }}>
                      {item.requiresSiteVisit ? null : (
                        <Chip
                          label={`×${String(item.quantity).padStart(2, "0")}`}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 700, fontSize: "0.75rem", borderRadius: "99px" }}
                        />
                      )}
                    </Box>
                  ) : null}

                  {canReadPayments ? <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 750,
                      color: "text.primary",
                      textAlign: { xs: "left", sm: "right" },
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {item.pricePending ? "Quote Pending" : formatCurrency(item.totalPrice)}
                  </Typography> : null}
                </Box>
              );
            })}
          </Box>
            </Box>
          </Box>

          {scheduleIsReady ? (
            <Box
              sx={{
                p: 2.5,
                mb: 3,
                borderRadius: "14px",
                border: `1px solid ${theme.palette.divider}`,
                bgcolor: theme.palette.surface?.subtle || "background.default",
              }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 750, color: "text.primary" }}>
                {items[0]?.title || "Order"} · {hasSiteVisitFlow && isInstallationStage ? "Installation" : hasSiteVisitFlow ? "Site visit" : "Delivery"} schedule
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Scheduled appointment
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
                  gap: 1.5,
                  mt: 2,
                }}
              >
                <Box sx={{ p: 1.5, borderRadius: "10px", bgcolor: "background.paper", border: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="caption" color="text.secondary">Date</Typography>
                  <Typography variant="body2" sx={{ mt: 0.4, fontWeight: 700 }}>
                    {scheduledDate ? formatShortDate(scheduledDate) : "Date not assigned"}
                  </Typography>
                </Box>
                <Box sx={{ p: 1.5, borderRadius: "10px", bgcolor: "background.paper", border: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="caption" color="text.secondary">Time</Typography>
                  <Typography variant="body2" sx={{ mt: 0.4, fontWeight: 700 }}>
                    {scheduledTime}
                  </Typography>
                </Box>
              </Box>
            </Box>
          ) : canWrite && workflowActions?.canConfirmSchedule && targetOrderId ? (
            <SchedulePicker
              type={hasSiteVisitFlow ? "SITE_VISIT" : "DELIVERY"}
              title={
                hasSiteVisitFlow
                  ? `${items[0]?.title || "Site visit"} · ${isInstallationStage ? "Installation" : "Site visit"} schedule`
                  : undefined
              }
              itemNames={items.map((item) => item.title).filter(Boolean)}
              schedule={confirmValues}
              slots={slots}
              loading={isLoadingSlots}
              error={slotsError?.message}
              onDateChange={(date) =>
                setConfirmValues((current) => ({
                  ...current,
                  date,
                  slotKey: "",
                  timeSlotId: "",
                  startTime: "",
                  endTime: "",
                }))
              }
              onShiftChange={(shift) =>
                setConfirmValues((current) => ({
                  ...current,
                  shift,
                  slotKey: "",
                  timeSlotId: "",
                  startTime: "",
                  endTime: "",
                }))
              }
              onSlotChange={(slot) =>
                setConfirmValues((current) => ({
                  ...current,
                  shift: slot.shift || "General",
                  slotKey: slot.slotKey,
                  timeSlotId: slot.timeSlotId || slot._id,
                  startTime: slot.startTime,
                  endTime: slot.endTime,
                }))
              }
              actionSection={
                <Button
                  size="small"
                  variant="contained"
                  fullWidth
                  onClick={handleConfirmOrder}
                  disabled={!confirmValues.slotKey || confirming}
                  sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 700 }}
                >
                  {confirming ? "Scheduling..." : backendWorkflow?.schedule?.actionLabel || ORDERS.CONFIRM}
                </Button>
              }
            />
          ) : null}

          {/* Bottom Two-Column Summary Cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr)",
              alignItems: "stretch",
              gap: 2.5,
            }}
          >
            {showOrderActions ? (
              <Box
                sx={{
                  order: hasSiteVisitFlow ? 2 : 1,
                  p: 2.5,
                  borderRadius: "14px",
                  border: `1px solid ${theme.palette.divider}`,
                  bgcolor: theme.palette.surface?.subtle || "background.default",
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 750, color: "text.primary" }}>
                  Workflow Actions
                </Typography>

                {isTechnicianAssignmentStage || (canReassignTechnician && allowTechnicianReassignment) ? (
                  <Stack spacing={0.75}>
                    <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700 }}>
                      {hasAssignedTechnician ? "Reassign technician" : "Assign technician"}
                    </Typography>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
                      <TextField
                        select
                        size="small"
                        fullWidth
                        label="Technician"
                        value={selectedTechId}
                        onChange={(event) => setSelectedTechId(event.target.value)}
                        disabled={!canAssignCurrentTechnician}
                        SelectProps={{ open: technicianMenuOpen, onOpen: () => setTechnicianMenuOpen(true), onClose: () => setTechnicianMenuOpen(false) }}
                        InputProps={{ startAdornment: <EngineeringOutlined sx={{ fontSize: 17, color: "primary.main", mr: 1 }} /> }}
                      >
                        <MenuItem value="" disabled>Select available technician</MenuItem>
                        {technicians.map((tech) => {
                          const unavailable = tech.isAvailable === false || tech.isActive === false;
                          return <MenuItem key={tech._id} value={tech._id} disabled={unavailable}>{tech.name}{unavailable ? " (Unavailable)" : ""}</MenuItem>;
                        })}
                      </TextField>
                      <Button size="small" variant="outlined" onClick={handleAssignTechnician} disabled={!canAssignCurrentTechnician || !selectedTechId || assigning || statusUpdating || selectedTechId === refId(assignedTechnician)} sx={{ minWidth: 112, borderRadius: "8px", textTransform: "none", fontWeight: 700, py: 0.95 }}>
                        {assigning ? hasAssignedTechnician ? "Saving..." : "Assigning..." : hasAssignedTechnician ? "Save reassignment" : "Assign"}
                      </Button>
                    </Stack>
                  </Stack>
                ) : hasAssignedTechnician ? (
                  <Box sx={{ p: 1.5, borderRadius: "10px", bgcolor: "background.paper", border: `1px solid ${theme.palette.divider}` }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center"><EngineeringOutlined sx={{ color: "primary.main" }} /><Box><Typography variant="caption" color="text.secondary">Assigned technician</Typography><Typography variant="body2" fontWeight={750}>{assignedTechnicianRecord?.name || "Technician assigned"}</Typography></Box></Stack>
                      {canReassignTechnician ? <Button size="small" onClick={() => setAllowTechnicianReassignment(true)} sx={{ textTransform: "none", fontWeight: 700 }}>Reassign</Button> : null}
                    </Stack>
                  </Box>
                ) : null}

                {showWorkflowStatusAction ? (
                  <>
                    {orderStatusError ? <Alert severity="error" variant="outlined">{orderStatusError}</Alert> : null}
                    <Stack spacing={0.75} sx={{ pt: 2.25 }}>
                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
                        <TextField select size="small" fullWidth label="Next status" value={selectedStatus || currentWorkflowStatus} onChange={(event) => { setSelectedStatus(event.target.value); setOrderCancelReason(""); setStatusMenuOpen(false); setStatusSaveError(""); }} SelectProps={{ open: statusMenuOpen, onOpen: () => setStatusMenuOpen(true), onClose: () => setStatusMenuOpen(false) }} InputProps={{ startAdornment: <SyncOutlined sx={{ fontSize: 17, color: "primary.main", mr: 1 }} /> }}>
                          {currentWorkflowStatus ? (
                            <MenuItem value={currentWorkflowStatus} disabled>
                              {currentWorkflowStatusLabel}
                            </MenuItem>
                          ) : null}
                          {nextStatusOptions.map((status) => (
                            <MenuItem key={status.code} value={status.code}>
                              {/completed|done/i.test(`${status.code || ""} ${status.label || ""}`) ? "Completed" : status.label || humanize(status.code)}
                            </MenuItem>
                          ))}
                        </TextField>
                        <Button size="small" variant="outlined" onClick={handleStatusUpdate} disabled={!selectedStatus || statusUpdating || assigning} sx={{ minWidth: 112, borderRadius: "8px", textTransform: "none", fontWeight: 700, py: 0.95 }}>{statusUpdating ? "Updating..." : "Update"}</Button>
                      </Stack>
                      {selectedStatusIsCancellation ? (
                        <TextField
                          fullWidth
                          size="small"
                          multiline
                          minRows={2}
                          label="Cancellation reason"
                          value={orderCancelReason}
                          onChange={(event) =>
                            setOrderCancelReason(
                              formatTextField("cancelReason", event.target.value),
                            )
                          }
                        />
                      ) : null}
                    </Stack>
                    {statusSaveError ? <Alert severity="error" variant="outlined">{statusSaveError}</Alert> : null}
                  </>
                ) : null}
              </Box>
            ) : null}
            {/* Compact read-only financial summary. All financial actions live in PaymentDrawer. */}
            {showPaymentSummary ? (
              <Box sx={{ order: hasSiteVisitFlow ? 1 : 2, p: 2.5, borderRadius: "14px", border: `1px solid ${theme.palette.divider}`, bgcolor: theme.palette.surface?.subtle || "background.default" }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 750 }}>Payment Summary</Typography>
                  <Button size="small" variant="contained" startIcon={<PaymentsOutlined />} onClick={() => setPaymentDrawerOpen(true)} sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 700 }}>{paymentSummaryAction}</Button>
                </Stack>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" }, gap: 1.5 }}>
                  {[["Final Amount", adjustedTotal, "primary.main"], ["Amount Paid", paidAmount, "success.main"], ...(balanceDue > 0 ? [["Balance Due", balanceDue, "warning.main"]] : [])].map(([label, value, color]) => <Box key={label}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography variant="body2" fontWeight={800} color={color}>{formatCurrency(value)}</Typography></Box>)}
                  <Box><Typography variant="caption" color="text.secondary">Payment Status</Typography><Typography variant="body2" fontWeight={800}>{displayPaymentStatus}</Typography></Box>
                </Box>
              </Box>
            ) : null}
            {isSiteVisitQuoteStage ? (
              <Box sx={{ mt: 2, p: 2.5, borderRadius: "14px", border: `1px solid ${theme.palette.divider}`, bgcolor: theme.palette.surface?.subtle || "background.default" }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Box><Typography variant="h6" sx={{ fontWeight: 750 }}>Quote Management</Typography><Typography variant="body2" color="text.secondary">Create and approve the quotation before continuing the order workflow.</Typography></Box>
                  <Chip label="Quote stage" color="warning" variant="outlined" />
                </Stack>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 1.25 }}>
                  <TextField label="Quotation Amount (₹)" type="number" size="small" value={siteVisitQuoteInput} onChange={(event) => setSiteVisitQuoteInput(event.target.value)} onKeyDown={(event) => { if (["+", "e", "E"].includes(event.key)) event.preventDefault(); }} InputLabelProps={{ shrink: true }} inputProps={{ min: 0.01, step: "0.01" }} />
                  <TextField label="Discount (₹)" type="number" size="small" value={discountAmount} onChange={(event) => setDiscountAmount(event.target.value)} onKeyDown={(event) => { if (["+", "e", "E"].includes(event.key)) event.preventDefault(); }} InputLabelProps={{ shrink: true }} inputProps={{ min: 0, step: "0.01" }} />
                  <TextField label="Final Amount (₹)" size="small" value={formatCurrency(Math.max(0, Number(siteVisitQuoteInput || 0) + finalizedTaxAmount - Number(discountAmount || 0)))} InputLabelProps={{ shrink: true }} InputProps={{ readOnly: true }} />
                </Box>
                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  label="Remarks"
                  size="small"
                  value={quoteRemarks}
                  onChange={(event) =>
                    setQuoteRemarks(
                      formatTextField("remarks", event.target.value),
                    )
                  }
                  sx={{ mt: 1.25 }}
                />
                <Button variant="contained" size="small" onClick={handleSaveSiteVisitQuote} disabled={savingSiteVisitQuote || !canEnterSiteVisitQuote || Number(siteVisitQuoteInput) <= 0 || Number(discountAmount) < 0 || Number(discountAmount) > Number(siteVisitQuoteInput)} sx={{ mt: 1.5, borderRadius: "8px", textTransform: "none", fontWeight: 700 }}>{savingSiteVisitQuote ? "Saving..." : "Generate Quote"}</Button>
              </Box>
            ) : null}
          </Box>
          <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
            <Button
              variant="text"
              onClick={onClose}
              sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 700, color: "primary.main" }}
            >
              Back to List
            </Button>
          </Box>
        </Box>
      </Drawer>

      <PaymentDrawer
        open={paymentDrawerOpen && canReadPayments}
        onClose={() => setPaymentDrawerOpen(false)}
        order={order}
        orderNumber={orderNumber}
        theme={theme}
        targetOrderId={targetOrderId}
        hasSiteVisitFlow={hasSiteVisitFlow}
        hasSavedSiteVisitQuote={hasSavedSiteVisitQuote}
        canEnterSiteVisitQuote={canEnterSiteVisitQuote}
        canCollectPayment={canCollectPayment}
        canRefund={canRefund}
        isFullyPaid={isFullyPaid}
        siteVisitQuoteInput={siteVisitQuoteInput}
        setSiteVisitQuoteInput={setSiteVisitQuoteInput}
        savingSiteVisitQuote={savingSiteVisitQuote}
        handleSaveSiteVisitQuote={handleSaveSiteVisitQuote}
        invoiceObj={invoiceObj}
        payments={payments}
        paymentMethods={paymentMethods}
        paidAmount={paidAmount}
        adjustedTotal={adjustedTotal}
        balanceDue={balanceDue}
        discountAmount={discountAmount}
        setDiscountAmount={setDiscountAmount}
        discountValue={discountValue}
        canAdjustPayment={canAdjustPayment}
        savingAdjustments={savingAdjustments}
        handleSaveAdjustments={handleSaveAdjustments}
        installmentAmount={installmentAmount}
        setInstallmentAmount={setInstallmentAmount}
        installmentMethod={installmentMethod}
        setInstallmentMethod={setInstallmentMethod}
        installmentReference={installmentReference}
        setInstallmentReference={setInstallmentReference}
        recordingPayment={recordingPayment}
        handleRecordPayment={handleRecordPayment}
        refundStatus={refundStatus}
        refundStatusDraft={refundStatusDraft}
        showRefundStatus={showRefundStatus}
        savingRefundStatus={savingRefundStatus}
        handleRefundStatusChange={handleRefundStatusChange}
        displayPaymentStatus={displayPaymentStatus}
        isCancelledOrder={isCancelledOrder}
      />

      {/* Printable Invoice Preview */}
      <Dialog
        open={invoicePreviewOpen}
        onClose={() => setInvoicePreviewOpen(false)}
        fullWidth
        maxWidth="md"
        scroll="paper"
        sx={{ "& .MuiDialog-container": { alignItems: "flex-start", py: 2 }, "& .MuiDialog-paper": { width: "min(900px, calc(100% - 32px))", maxWidth: "900px", maxHeight: "calc(100% - 32px)", m: 0 } }}
        PaperProps={{ sx: { maxHeight: "calc(100% - 32px)", bgcolor: "background.default", overflow: "hidden" } }}
      >
        <DialogTitle
          className="invoice-preview-no-print"
          sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, fontWeight: 800 }}
        >
          Invoice Preview
          <IconButton aria-label="Close invoice preview" onClick={() => setInvoicePreviewOpen(false)}>
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 1, bgcolor: "grey.100", overflow: "auto", display: "block", textAlign: "left" }}>
          <InvoicePreview
            order={{ ...order, orderNumber, status: trackingStatus }}
            invoice={invoiceObj}
            items={items}
            customer={resolvedCustomer}
            address={resolvedAddress}
          />
        </DialogContent>
        <DialogActions className="invoice-preview-no-print" sx={{ px: 2.5, py: 1.5 }}>
          <Button
            variant="contained"
            startIcon={<PrintOutlined />}
            onClick={() => window.print()}
          >
            Print / Download PDF
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
