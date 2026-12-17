/**
 * @file SchedulePicker.jsx
 * @description Modern delivery / site-visit schedule picker.
 *   – Date pills in a horizontal scrollable row with working native date input picker
 *   – Time-slot cards in an auto-fill responsive grid showing duration details
 *   – Shows available slots fitting within start and end time based on installation duration
 */
import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import { alpha, useTheme } from "@mui/material/styles";
import EventOutlined from "@mui/icons-material/EventOutlined";
import AccessTimeRounded from "@mui/icons-material/AccessTimeRounded";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import ConstructionOutlined from "@mui/icons-material/ConstructionOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import { formatSlotTime, todayIstDate } from "../../utils/format.js";
import { Loader } from "../common/Loader.jsx";

/* ───────── helpers ───────── */
const addDays = (isoDate, days) => {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};
const fmtDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", timeZone: "UTC",
  });
const fmtDay = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short", timeZone: "UTC",
  });

/* ───────── date pill ───────── */
const DatePill = ({ iso, label, sublabel, selected, onClick }) => (
  <Box
    component="button"
    type="button"
    onClick={onClick}
    sx={(t) => ({
      all: "unset",
      boxSizing: "border-box",
      cursor: "pointer",
      flexShrink: 0,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 0.25,
      minWidth: 72,
      px: 1.5,
      py: 1.25,
      borderRadius: "12px",
      border: "1.5px solid",
      borderColor: selected ? "primary.main" : "divider",
      bgcolor: selected ? "primary.main" : "background.paper",
      color: selected ? "primary.contrastText" : "text.primary",
      transition: "all 130ms ease",
      "&:hover": {
        borderColor: "primary.main",
        bgcolor: selected ? "primary.dark" : alpha(t.palette.primary.main, 0.06),
      },
    })}
  >
    <Typography
      sx={{
        fontSize: "10px",
        fontWeight: 700,
        lineHeight: 1,
        textTransform: "uppercase",
        letterSpacing: "0.04em",
        opacity: 0.8,
      }}
    >
      {label}
    </Typography>
    <Typography sx={{ fontSize: "13px", fontWeight: 700, lineHeight: 1.3 }}>
      {sublabel}
    </Typography>
  </Box>
);

/* ───────── date picker button (custom date) ───────── */
const CustomDatePill = ({ selected, date, min, onChange }) => {
  const inputRef = useRef(null);

  const handleClick = () => {
    if (inputRef.current) {
      if (typeof inputRef.current.showPicker === "function") {
        inputRef.current.showPicker();
      } else {
        inputRef.current.focus();
        inputRef.current.click();
      }
    }
  };

  return (
    <Box
      component="button"
      type="button"
      onClick={handleClick}
      sx={(t) => ({
        all: "unset",
        boxSizing: "border-box",
        position: "relative",
        cursor: "pointer",
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 0.25,
        minWidth: 72,
        px: 1.5,
        py: 1.25,
        borderRadius: "12px",
        border: "1.5px dashed",
        borderColor: selected ? "primary.main" : "divider",
        bgcolor: selected ? "primary.main" : "background.paper",
        color: selected ? "primary.contrastText" : "text.secondary",
        transition: "all 130ms ease",
        "&:hover": {
          borderColor: "primary.main",
          bgcolor: selected ? "primary.dark" : alpha(t.palette.primary.main, 0.06),
          color: selected ? "primary.contrastText" : "primary.main",
        },
      })}
    >
      <CalendarMonthOutlined sx={{ fontSize: 16, mb: 0.25 }} />
      <Typography sx={{ fontSize: "11px", fontWeight: 700, lineHeight: 1.2 }}>
        {selected ? fmtDate(date) : "Pick date"}
      </Typography>
      <input
        ref={inputRef}
        type="date"
        value={date || ""}
        min={min}
        onChange={(e) => {
          if (e.target.value) onChange(e.target.value);
        }}
        style={{
          position: "absolute",
          opacity: 0,
          pointerEvents: "none",
          width: 0,
          height: 0,
        }}
      />
    </Box>
  );
};

/* ───────── time slot card ───────── */
const TimeCard = ({ slot, selected, onClick }) => {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={(t) => ({
        all: "unset",
        boxSizing: "border-box",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
        px: 1.25,
        py: 0.85,
        borderRadius: "10px",
        border: "1.5px solid",
        borderColor: selected ? "primary.main" : "divider",
        bgcolor: selected ? alpha(t.palette.primary.main, 0.08) : "background.default",
        color: selected ? "primary.main" : "text.primary",
        transition: "all 130ms ease",
        "&:hover": {
          borderColor: "primary.main",
          bgcolor: alpha(t.palette.primary.main, 0.05),
          color: "primary.main",
        },
      })}
    >
      <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
        <AccessTimeRounded
          sx={{
            fontSize: 16,
            flexShrink: 0,
            color: selected ? "primary.main" : "text.secondary",
          }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: "13px", fontWeight: selected ? 700 : 600, lineHeight: 1.2 }}>
            {formatSlotTime(slot.startTime)} – {formatSlotTime(slot.endTime)}
          </Typography>
          {slot.slotDurationMinutes ? (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", fontSize: "11px" }}>
              Duration: {slot.slotDurationMinutes} Min
            </Typography>
          ) : null}
        </Box>
      </Stack>

      {selected ? (
        <CheckCircleRounded sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }} />
      ) : null}
    </Box>
  );
};

/* ───────── main component ───────── */
export const SchedulePicker = ({
  type,
  title,
  itemNames,
  schedule,
  slots,
  loading,
  error,
  actionSection,
  technicianSection,
  onDateChange,
  onShiftChange,
  onSlotChange,
}) => {
  const theme = useTheme();
  const today = todayIstDate();
  const isVisit = type === "SITE_VISIT";
  const TypeIcon = isVisit ? ConstructionOutlined : LocalShippingOutlined;
  const typeLabel = isVisit ? "Site visit" : "Delivery";

  // 3 quick dates: today, tomorrow, day after
  const quickDates = [0, 1, 2].map((n) => addDays(today, n));
  const quickDateLabels = [
    { label: "Today", sublabel: fmtDate(quickDates[0]) },
    { label: "Tomorrow", sublabel: fmtDate(quickDates[1]) },
    { label: fmtDay(quickDates[2]), sublabel: fmtDate(quickDates[2]) },
  ];
  const scheduleDate = schedule?.date || today;
  const isCustom = !quickDates.includes(scheduleDate);
  const shiftOptions = [...new Set((slots || []).map((slot) => slot.shift || "General"))];
  const [localShift, setLocalShift] = useState(schedule?.shift || "");
  useEffect(() => {
    const nextShift = schedule?.shift && shiftOptions.includes(schedule.shift)
      ? schedule.shift
      : shiftOptions[0] || "";
    setLocalShift(nextShift);
    if (nextShift && nextShift !== schedule?.shift) onShiftChange?.(nextShift);
    // The shift list is derived from the API response for the selected date.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schedule?.shift, shiftOptions.join("|")]);
  const selectedShift = schedule?.shift || localShift || shiftOptions[0] || "";

  // Available slots are already split into fixed order-duration intervals by the API.
  const availableSlots = (slots || []).filter(
    (slot) => slot.available !== false && (slot.shift || "General") === selectedShift,
  );

  return (
    <Box
      sx={{
        borderRadius: "14px",
        border: "1px solid",
        borderColor: "divider",
        bgcolor: "background.paper",
        overflow: "hidden",
      }}
    >
      {/* ── Header strip ─────────────────────────────────── */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{
          px: 2,
          py: 1.5,
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: (t) => alpha(t.palette.primary.main, 0.04),
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: "8px",
              display: "grid",
              placeItems: "center",
              bgcolor: "primary.main",
              color: "primary.contrastText",
              flexShrink: 0,
            }}
          >
            <TypeIcon sx={{ fontSize: 17 }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: "13px", fontWeight: 700, lineHeight: 1.2 }}>
              {title || `${typeLabel} schedule`}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
              For {itemNames.join(", ")}
            </Typography>
          </Box>
        </Stack>
      </Stack>

      {/* ── Date row ─────────────────────────────────────── */}
      <Box sx={{ px: 2, pt: 2, pb: 1 }}>
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 1.25 }}>
          <EventOutlined sx={{ fontSize: 14, color: "text.secondary" }} />
          <Typography
            sx={{
              fontSize: "10.5px",
              fontWeight: 700,
              color: "text.secondary",
              textTransform: "uppercase",
              letterSpacing: "0.07em",
            }}
          >
            Select {typeLabel.toLowerCase()} date
          </Typography>
        </Stack>

        {/* Scrollable horizontal date pills */}
        <Box
          sx={{
            display: "flex",
            gap: 1,
            overflowX: "auto",
            pb: 0.5,
            "&::-webkit-scrollbar": { display: "none" },
            scrollbarWidth: "none",
          }}
        >
          {quickDates.map((iso, i) => (
            <DatePill
              key={iso}
              iso={iso}
              label={quickDateLabels[i].label}
              sublabel={quickDateLabels[i].sublabel}
              selected={scheduleDate === iso}
              onClick={() => onDateChange(iso)}
            />
          ))}
          <CustomDatePill
            selected={isCustom}
            date={scheduleDate}
            min={today}
            onChange={onDateChange}
          />
        </Box>
      </Box>

      {/* ── Time slot grid ───────────────────────────────── */}
      {shiftOptions.length > 1 ? (
        <Box sx={{ px: 2, pt: 1, pb: 1 }}>
          <Typography sx={{ fontSize: "10.5px", fontWeight: 700, color: "text.secondary", textTransform: "uppercase", letterSpacing: "0.07em", mb: 1 }}>
            Select shift
          </Typography>
          <Box sx={{ display: "flex", gap: 1, overflowX: "auto", pb: 0.5 }}>
            {shiftOptions.map((shift) => (
              <Box
                key={shift}
                component="button"
                type="button"
                onClick={() => {
                  setLocalShift(shift);
                  onShiftChange?.(shift);
                }}
                sx={(t) => ({
                  all: "unset",
                  boxSizing: "border-box",
                  cursor: "pointer",
                  px: 1.75,
                  py: 1,
                  borderRadius: "10px",
                  border: "1.5px solid",
                  borderColor: selectedShift === shift ? "primary.main" : "divider",
                  bgcolor: selectedShift === shift ? "primary.main" : "background.paper",
                  color: selectedShift === shift ? "primary.contrastText" : "text.primary",
                  fontSize: "13px",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  "&:hover": { borderColor: "primary.main", bgcolor: selectedShift === shift ? "primary.dark" : alpha(t.palette.primary.main, 0.06) },
                })}
              >
                {shift}
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
      <Box sx={{ px: 2, pb: 2, pt: 0.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.25 }}>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <AccessTimeRounded sx={{ fontSize: 14, color: "text.secondary" }} />
            <Typography
              sx={{
                fontSize: "10.5px",
                fontWeight: 700,
                color: "text.secondary",
                textTransform: "uppercase",
                letterSpacing: "0.07em",
              }}
            >
              Available time slots (order duration)
            </Typography>
          </Stack>
          {availableSlots.length > 0 && availableSlots[0].requiredDurationMinutes ? (
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: "11px" }}>
              Min duration: {availableSlots[0].requiredDurationMinutes} mins
            </Typography>
          ) : null}
        </Stack>

        {loading ? (
          <Loader fullScreen={false} />
        ) : error ? (
          <Typography variant="body2" color="error.main" sx={{ py: 1 }}>
            {error}
          </Typography>
        ) : !availableSlots.length ? (
          <Box
            sx={{
              py: 2,
              px: 2,
              borderRadius: "10px",
              bgcolor: (t) => alpha(t.palette.warning.main, 0.07),
              border: "1px solid",
              borderColor: (t) => alpha(t.palette.warning.main, 0.25),
              display: "flex",
              alignItems: "center",
              gap: 1.25,
            }}
          >
            <InfoOutlined sx={{ color: "warning.main", fontSize: 20, flexShrink: 0 }} />
            <Box>
              <Typography variant="body2" fontWeight={600} color="text.primary">
                No slots available on this date
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Slots may have passed, be fully booked, or not fit the 120-minute order duration. Please choose another date.
              </Typography>
            </Box>
          </Box>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" },
              gap: 0.75,
            }}
          >
            {availableSlots.map((slot) => (
              <TimeCard
                key={slot.slotKey || slot._id}
                slot={slot}
                selected={schedule?.slotKey === slot.slotKey}
                onClick={() => onSlotChange(slot)}
              />
            ))}
          </Box>
        )}
      </Box>

      {actionSection ? (
        <Box sx={{ borderTop: "1px solid", borderColor: "divider" }}>
          <Box sx={{ px: 2, py: 1.5 }}>{actionSection}</Box>
        </Box>
      ) : null}

      {technicianSection ? (
        <Box sx={{ borderTop: "1px solid", borderColor: "divider" }}>
          <Box sx={{ px: 2, py: 1.5 }}>{technicianSection}</Box>
        </Box>
      ) : null}
    </Box>
  );
};

export default SchedulePicker;
