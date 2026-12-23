/**
 * @file ReviewStep.jsx
 * @description Step 3 — Schedule & payment.
 *
 * Layout:
 *   1. Customer + Delivery address (side by side on md+)
 *   2. Order cart with product removal
 *   3. Payment section
 *      a. Status choice  → Pay Later | Partial payment | Pay now
 *      b. If PARTIAL: save the advance before selecting a schedule
 *      c. If PAID: the full payable amount is applied automatically
 *      c. If UNPAID: outstanding balance box only
 *   4. Delivery scheduling (revealed once payment details are "complete")
 */
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Divider from "@mui/material/Divider";
import { alpha, useTheme } from "@mui/material/styles";

import PersonOutline from "@mui/icons-material/PersonOutline";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import QrCode2 from "@mui/icons-material/QrCode2";
import CreditCardOutlined from "@mui/icons-material/CreditCardOutlined";
import AccountBalanceOutlined from "@mui/icons-material/AccountBalanceOutlined";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import HourglassTopRounded from "@mui/icons-material/HourglassTopRounded";
import LockClockOutlined from "@mui/icons-material/LockClockOutlined";
import EventAvailableOutlined from "@mui/icons-material/EventAvailableOutlined";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";

import { CartPanel } from "./CartPanel.jsx";
import { formatCurrency } from "../../utils/format.js";

/* ─────────────────────────── constants ──────────────────────────────── */

const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash", hint: "Collect in person", Icon: PaymentsOutlined },
  { value: "UPI", label: "UPI / QR", hint: "Scan & pay", Icon: QrCode2 },
  { value: "CARD", label: "Card", hint: "Credit / debit", Icon: CreditCardOutlined },
  { value: "NETBANKING", label: "Net banking", hint: "Bank transfer", Icon: AccountBalanceOutlined },
];

/* ─────────────────────────── sub-components ─────────────────────────── */

/** Bordered summary card with an icon-label header and optional edit button. */
const InfoCard = ({ icon: Icon, title, onEdit, children }) => {
  const theme = useTheme();
  return (
    <Box
      sx={{
        p: 2.25,
        borderRadius: `${theme.shape.borderRadiusLg}px`,
        border: 1,
        borderColor: "divider",
        bgcolor: "background.paper",
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Icon sx={{ color: "primary.main", fontSize: 20 }} />
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
            {title}
          </Typography>
        </Stack>
        {onEdit ? (
          <Button size="small" onClick={onEdit} sx={{ fontWeight: 600 }}>
            Edit
          </Button>
        ) : null}
      </Stack>
      {children}
    </Box>
  );
};

/** Large radio-style tile button. */
const ChoiceTile = ({ selected, onClick, children, disabled = false }) => (
  <Box
    component="button"
    type="button"
    role="radio"
    aria-checked={selected}
    disabled={disabled}
    onClick={onClick}
    sx={(t) => ({
      all: "unset",
      boxSizing: "border-box",
      cursor: disabled ? "not-allowed" : "pointer",
      position: "relative",
      display: "flex",
      flexDirection: "column",
      gap: 0.5,
      p: 2,
      borderRadius: `${t.shape.borderRadiusMd}px`,
      border: "1.5px solid",
      borderColor: selected ? "primary.main" : "divider",
      bgcolor: selected ? alpha(t.palette.primary.main, 0.06) : "background.paper",
      transition: "all 140ms ease",
      "&:hover": disabled ? undefined : { borderColor: "primary.main" },
      "&:disabled": { opacity: 0.6 },
      "&:focus-visible": { boxShadow: t.palette.shadows?.focus },
    })}
  >
    {children}
    {selected ? (
      <CheckCircleRounded
        sx={{ position: "absolute", top: 10, right: 10, fontSize: 20, color: "primary.main" }}
      />
    ) : null}
  </Box>
);

/** Compact method tile (smaller, 4-up grid). */
const MethodTile = ({ selected, onClick, Icon, label, hint, disabled = false }) => (
  <Box
    component="button"
    type="button"
    role="radio"
    aria-checked={selected}
    disabled={disabled}
    onClick={onClick}
    sx={(t) => ({
      all: "unset",
      boxSizing: "border-box",
      cursor: disabled ? "not-allowed" : "pointer",
      position: "relative",
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      gap: 0.5,
      p: 1.5,
      minHeight: 76,
      borderRadius: `${t.shape.borderRadiusMd}px`,
      border: "1.5px solid",
      borderColor: selected ? "primary.main" : "divider",
      bgcolor: selected ? alpha(t.palette.primary.main, 0.06) : "background.paper",
      transition: "all 140ms ease",
      "&:hover": disabled ? undefined : { borderColor: "primary.main" },
      "&:disabled": { opacity: 0.6 },
    })}
  >
    <Icon sx={{ fontSize: 22, color: selected ? "primary.main" : "text.secondary", mb: 0.25 }} />
    <Typography variant="body2" fontWeight={700} sx={{ lineHeight: 1.2 }}>
      {label}
    </Typography>
    <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.3 }}>
      {hint}
    </Typography>
    {selected ? (
      <CheckCircleRounded
        sx={{ position: "absolute", top: 8, right: 8, fontSize: 16, color: "primary.main" }}
      />
    ) : null}
  </Box>
);

/** Section divider with label. */
const SectionLabel = ({ children }) => (
  <Typography
    variant="overline"
    color="text.secondary"
    sx={{ display: "block", mb: 1.25, fontSize: "11px", letterSpacing: "0.08em", fontWeight: 700 }}
  >
    {children}
  </Typography>
);

/* ─────────────────────────── main component ─────────────────────────── */

/**
 * @param {Object} props
 * @param {Object}   props.customer           - { fullName, mobile, email }
 * @param {Object}   props.address            - { doorNo, apartmentName, street, area, city, pincode }
 * @param {Array}    props.items              - cart items array
 * @param {Object}   props.totals             - { subtotal, taxAmount, totalAmount }
 * @param {string}   props.paymentStatus      - "UNPAID" | "PARTIAL" | "PAID"
 * @param {string}   props.paymentMethod      - "CASH" | "UPI" | "CARD" | "NETBANKING"
 * @param {string}   props.amountReceived     - string / number
 * @param {boolean}  props.partialPaymentSubmitted - whether the initial payment has been saved
 * @param {string}   props.transactionRef     - string
 * @param {Function} props.onStatusChange     - (status) => void
 * @param {Function} props.onMethodChange     - (method) => void
 * @param {Function} props.onAmountChange     - (value) => void
 * @param {Function} props.onTransactionRefChange - (value) => void
 * @param {Function} props.onEditCustomer     - () => void
 * @param {Function} props.onEditItems        - () => void
 * @param {Function} props.onRemoveItem       - (itemId) => void
 * @param {ReactNode} props.scheduleSection   - JSX for delivery schedule picker, passed from parent
 */
export const ReviewStep = ({
  customer,
  address,
  items,
  totals,
  paymentStatus,
  paymentMethod,
  amountReceived,
  transactionRef,
  partialPaymentSubmitted = false,
  partialPaymentSubmitting = false,
  partialPaymentError = "",
  discountAmount = 0,
  discountDraft = "0",
  onStatusChange,
  onMethodChange,
  onAmountChange,
  onTransactionRefChange,
  onDiscountDraftChange,
  onApplyDiscount,
  onSubmitPartialPayment,
  onEditCustomer,
  onEditItems,
  onRemoveItem,
  scheduleSection,
}) => {
  const theme = useTheme();

  const addressLine = [address.doorNo, address.apartmentName, address.street, address.area]
    .filter(Boolean)
    .join(", ");
  const isSiteVisitOrder = items.some((item) => item.product?.requiresSiteVisit);
  const payableTotal = Math.max(0, Number(totals.totalAmount || 0) - Number(discountAmount || 0));
  const maximumPartialPayment = Math.max(0, (Math.round(payableTotal * 100) - 1) / 100);
  const showRemainingBalance =
    !partialPaymentError &&
    Number(amountReceived) > 0 &&
    Number(amountReceived) < payableTotal;

  // Scheduling is unlocked after payment details have been saved.
  const paymentComplete =
    isSiteVisitOrder ||
    paymentStatus === "UNPAID" ||
    (paymentStatus === "PAID" &&
      Boolean(paymentMethod) &&
      Number(amountReceived) === payableTotal) ||
    (paymentStatus === "PARTIAL" && partialPaymentSubmitted);

  return (
    <Stack spacing={3}>
      {/* ── Page heading ─────────────────────────────────────────── */}
      <Box>
        <Typography variant="h5" fontWeight={700} sx={{ mb: 0.5 }}>
          Review & confirm
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {isSiteVisitOrder
            ? "Confirm order details and schedule the site visit."
            : "Confirm order details, choose payment, then schedule delivery."}
        </Typography>
      </Box>

      {/* ── 1. Customer + Address ─────────────────────────────────── */}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
        }}
      >
        <InfoCard icon={PersonOutline} title="Customer" onEdit={onEditCustomer}>
          <Typography fontWeight={700} sx={{ lineHeight: 1.4 }}>
            {customer.fullName}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {customer.mobile}
          </Typography>
          {customer.email ? (
            <Typography variant="body2" color="text.secondary">
              {customer.email}
            </Typography>
          ) : null}
        </InfoCard>

        <InfoCard
          icon={LocationOnOutlined}
          title={isSiteVisitOrder ? "Site visit address" : "Delivery address"}
          onEdit={onEditCustomer}
        >
          <Typography fontWeight={600} sx={{ lineHeight: 1.4 }}>
            {addressLine || "—"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {[address.city, address.pincode].filter(Boolean).join(" – ")}
          </Typography>
        </InfoCard>
      </Box>

      {/* ── 2. Order cart ─────────────────────────────────────────── */}
      <Box
        sx={{
          p: 2.25,
          borderRadius: `${theme.shape.borderRadiusLg}px`,
          border: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="overline" color="text.secondary">
            Order items
          </Typography>
          {onEditItems ? (
            <Button size="small" onClick={onEditItems} sx={{ fontWeight: 600 }}>
              Add Products
            </Button>
          ) : null}
        </Stack>
        <CartPanel
          items={items}
          totals={totals}
          onRemove={onRemoveItem}
          removeAtRowEnd
          hidePendingPrice
          hideTotal={paymentStatus === "PAID" || paymentStatus === "PARTIAL"}
        />
      </Box>

      {/* ── 3. Payment section ───────────────────────────────────── */}
      {!isSiteVisitOrder ? (
        <Box
          sx={{
            p: 2.5,
            borderRadius: `${theme.shape.borderRadiusLg}px`,
            border: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
          }}
        >
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
          <PaymentsOutlined sx={{ color: "primary.main", fontSize: 20 }} />
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
            Payment
          </Typography>
        </Stack>

        {/* 3a. Status choice — Pay Later | Paid in Advance */}
        <SectionLabel>Payment timing</SectionLabel>
        <Box
          role="radiogroup"
          aria-label="Payment timing"
          sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" }, mb: 2.5 }}
        >
          <ChoiceTile
            selected={paymentStatus === "UNPAID"}
            onClick={() => onStatusChange("UNPAID")}
            disabled={partialPaymentSubmitted}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
              <HourglassTopRounded sx={{ fontSize: 20, color: paymentStatus === "UNPAID" ? "primary.main" : "text.secondary" }} />
              <Typography fontWeight={700}>Pay later</Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: "none" }}>
              Collect on delivery — outstanding balance recorded
            </Typography>
          </ChoiceTile>

          <ChoiceTile
            selected={paymentStatus === "PARTIAL"}
            onClick={() => onStatusChange("PARTIAL")}
            disabled={partialPaymentSubmitted}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
              <PaymentsOutlined sx={{ fontSize: 20, color: paymentStatus === "PARTIAL" ? "primary.main" : "text.secondary" }} />
              <Typography fontWeight={700}>Partial payment</Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: "none" }}>
              Record an advance and collect the balance in installments
            </Typography>
          </ChoiceTile>

          <ChoiceTile
            selected={paymentStatus === "PAID"}
            onClick={() => onStatusChange("PAID")}
            disabled={partialPaymentSubmitted}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
              <CheckCircleRounded sx={{ fontSize: 20, color: paymentStatus === "PAID" ? "primary.main" : "text.secondary" }} />
              <Typography fontWeight={700}>Pay now</Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: "none" }}>
              Apply the full payable amount automatically
            </Typography>
          </ChoiceTile>
        </Box>

        {/* 3b. Paid or partial branch — method + amount + ref */}
        {(paymentStatus === "PAID" || paymentStatus === "PARTIAL") && (
          <Stack spacing={2.5}>
            <Divider />

            {/* Method tiles */}
            <Box>
              <SectionLabel>Payment method</SectionLabel>
              <Box
                role="radiogroup"
                aria-label="Payment method"
                sx={{
                  display: "grid",
                  gap: 1.25,
                  gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" },
                }}
              >
                {PAYMENT_METHODS.map(({ value, label, hint, Icon }) => (
                  <MethodTile
                    key={value}
                    selected={paymentMethod === value}
                    onClick={() => onMethodChange(value)}
                    Icon={Icon}
                    label={label}
                    hint={hint}
                    disabled={partialPaymentSubmitted}
                  />
                ))}
              </Box>
            </Box>

            {/* Amount received + Transaction reference */}
            <Box
              sx={{
                display: "grid",
                gap: 2,
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
              }}
            >
              {paymentStatus === "PAID" || paymentStatus === "PARTIAL" ? (
                <Box sx={{ display: "grid", gridColumn: "1 / -1", gridTemplateColumns: { xs: "1fr", sm: "minmax(0, 1fr) auto" }, gap: 1, alignItems: "start" }}>
                  <TextField
                    label="Discount"
                    type="number"
                    value={discountDraft}
                    onChange={(e) => onDiscountDraftChange(e.target.value)}
                    disabled={partialPaymentSubmitted}
                    size="small"
                    inputProps={{ min: 0, max: totals.totalAmount, step: "0.01" }}
                  />
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => onApplyDiscount(discountDraft)}
                    disabled={partialPaymentSubmitted}
                    sx={{ minHeight: 40, whiteSpace: "nowrap" }}
                  >
                    Apply
                  </Button>
                  <Box
                    sx={{
                      gridColumn: "1 / -1",
                      justifySelf: "start",
                      width: { xs: "100%", sm: "fit-content" },
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                      mt: 0.5,
                      p: 1.25,
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 2,
                      bgcolor: "action.hover",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, whiteSpace: "nowrap" }}>
                      <Typography variant="body2" fontWeight={500} color="text.secondary">
                        Discount amount
                      </Typography>
                      <Typography variant="body1" fontWeight={600} color="text.primary" sx={{ fontVariantNumeric: "tabular-nums" }}>
                        {formatCurrency(discountAmount)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, whiteSpace: "nowrap" }}>
                      <Typography variant="body2" fontWeight={500} color="text.secondary">
                        Total payable
                      </Typography>
                      <Typography variant="body1" fontWeight={600} color="primary.main" sx={{ fontVariantNumeric: "tabular-nums" }}>
                        {formatCurrency(payableTotal)}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              ) : null}
              <Box
                sx={{
                  gridColumn: "1 / -1",
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "minmax(0, 1fr)",
                    sm: paymentStatus === "PARTIAL"
                      ? "minmax(0, 1fr) minmax(0, 1fr) auto"
                      : "minmax(0, 1fr) minmax(0, 1fr)",
                  },
                  gap: 1,
                  alignItems: "start",
                }}
              >
                <TextField
                  label="Amount received (₹)"
                  type="number"
                  value={amountReceived}
                  onChange={(e) => onAmountChange(e.target.value)}
                  size="small"
                  required
                  disabled={paymentStatus === "PARTIAL" && partialPaymentSubmitted}
                  InputProps={{ readOnly: paymentStatus === "PAID" }}
                  sx={{
                    gridColumn: paymentMethod === "CASH"
                      ? { xs: "1 / -1", sm: paymentStatus === "PARTIAL" ? "1 / 3" : "1 / -1" }
                      : undefined,
                    "& .MuiFormHelperText-root": {
                      color: "warning.main",
                      ...(showRemainingBalance
                        ? {
                            marginTop: 1,
                            marginLeft: 0,
                            marginRight: 0,
                            marginBottom: 0,
                            width: "100%",
                          }
                        : {}),
                    },
                  }}
                  inputProps={{
                    min: paymentStatus === "PARTIAL" ? 0.01 : 0,
                    max: paymentStatus === "PARTIAL" ? maximumPartialPayment : payableTotal,
                    step: "0.01",
                  }}
                  error={paymentStatus === "PARTIAL" && Boolean(partialPaymentError)}
                  helperText={
                    partialPaymentError ||
                    (paymentStatus === "PAID"
                      ? "Full payable amount will be applied."
                      : showRemainingBalance
                        ? (
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "baseline",
                                justifyContent: "flex-start",
                                gap: 1.5,
                                width: "fit-content",
                              }}
                            >
                              <Typography variant="body2" fontWeight={700} color="text.primary">
                                Remaining balance:
                              </Typography>
                              <Typography
                                variant="h6"
                                fontWeight={800}
                                color="primary.main"
                                sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
                              >
                                {formatCurrency(payableTotal - Number(amountReceived))}
                              </Typography>
                            </Box>
                          )
                        : partialPaymentSubmitted
                          ? "Payment saved. Complete the delivery schedule below."
                          : " ")
                  }
                />
                {paymentMethod !== "CASH" ? (
                  <TextField
                    label="Transaction / reference no. (optional)"
                    value={transactionRef}
                    onChange={(e) => onTransactionRefChange(e.target.value)}
                    disabled={partialPaymentSubmitted}
                    size="small"
                    helperText=" "
                  />
                ) : null}
                {paymentStatus === "PARTIAL" ? (
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={onSubmitPartialPayment}
                    disabled={partialPaymentSubmitted || partialPaymentSubmitting}
                    sx={{ minHeight: 40, whiteSpace: "nowrap", gridColumn: { xs: "1", sm: "auto" } }}
                  >
                    {partialPaymentSubmitting
                      ? "Submitting…"
                      : partialPaymentSubmitted
                        ? "Submitted"
                        : "Submit"}
                  </Button>
                ) : null}
              </Box>
            </Box>
          </Stack>
        )}

        {/* 3c. UNPAID branch — outstanding balance box */}
        {paymentStatus === "UNPAID" && (
          <Box
            sx={{
              mt: 0.5,
              p: 2,
              borderRadius: `${theme.shape.borderRadiusMd}px`,
              bgcolor: alpha(theme.palette.warning.main, 0.07),
              border: "1px solid",
              borderColor: alpha(theme.palette.warning.main, 0.25),
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="body2" fontWeight={700} color="warning.dark">
                Outstanding balance
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Amount to be collected on delivery
              </Typography>
            </Box>
            <Typography variant="h4" fontWeight={800} color="warning.dark" sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
              {formatCurrency(totals.totalAmount)}
            </Typography>
          </Box>
        )}
        </Box>
      ) : null}

      {/* ── 4. Delivery scheduling (revealed once payment is complete) ── */}
      {paymentComplete ? (
        <Box>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
            <EventAvailableOutlined sx={{ color: "primary.main", fontSize: 20 }} />
            <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
              {isSiteVisitOrder ? "Site visit schedule" : "Delivery schedule"}
            </Typography>
          </Stack>
          {scheduleSection}
        </Box>
      ) : (
        <Box
          sx={{
            p: 2.5,
            borderRadius: `${theme.shape.borderRadiusLg}px`,
            border: "1.5px dashed",
            borderColor: "divider",
            display: "flex",
            alignItems: "center",
            gap: 2,
            color: "text.disabled",
          }}
        >
          <LockClockOutlined sx={{ fontSize: 28, flexShrink: 0 }} />
          <Box>
            <Typography variant="body2" fontWeight={600}>
              {isSiteVisitOrder ? "Site visit slot selection locked" : "Delivery slot selection locked"}
            </Typography>
            <Typography variant="caption">
              {isSiteVisitOrder
                ? "Complete the order details to unlock site visit scheduling."
                : "Complete payment details above to unlock delivery scheduling."}
            </Typography>
          </Box>
        </Box>
      )}
    </Stack>
  );
};

export default ReviewStep;
