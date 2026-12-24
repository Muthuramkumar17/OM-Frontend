/**
 * @file OrderCalendar.jsx
 * @description Enterprise Calendar & Dispatch Scheduler matching reference:
 *   - Header with View Switcher (Day, Week, Month) & Date Stepper
 *   - 1/4 Left: Mini Month Navigator & Schedule Summary Donut / Filter Card
 *   - 3/4 Right: Interactive Time-Grid Scheduler (Hour rows 7 AM - 6 PM, technician cards, conflicts, buffer windows)
 */
import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import IconButton from "@mui/material/IconButton";
import Chip from "@mui/material/Chip";
import TextField from "@mui/material/TextField";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import { useTheme } from "@mui/material/styles";

// Icons
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import AccessTimeOutlined from "@mui/icons-material/AccessTimeOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import PersonOutline from "@mui/icons-material/PersonOutline";
import AddCircleOutline from "@mui/icons-material/AddCircleOutline";
import TimerOutlined from "@mui/icons-material/TimerOutlined";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";
import HourglassEmpty from "@mui/icons-material/HourglassEmpty";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import TuneOutlined from "@mui/icons-material/TuneOutlined";
import FilterAltOff from "@mui/icons-material/FilterAltOff";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import RefreshOutlined from "@mui/icons-material/RefreshOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import ExpandLess from "@mui/icons-material/ExpandLess";
import DownloadOutlined from "@mui/icons-material/DownloadOutlined";

import { listVisits, listTechnicians, listMaster, listOrderStatuses } from "../../services/api.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { usePermission } from "../../hooks/usePermission.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { ROUTES } from "../../constants/routes.js";
import { humanize, idOf, todayIstDate } from "../../utils/format.js";
const OrderDetailsDrawer = lazy(() => import("./OrderDetailsDrawer.jsx"));
const OrderBooking = lazy(() => import("./OrderBooking.jsx"));
import { printInstallationTaskList } from "./installationSchedulePrint.js";

const BRAND_DARK = "#0A6B62";
const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

const pad2 = (val) => String(val).padStart(2, "0");
const getItemProductId = (item) => {
  const product = item?.productId ?? item?.product;
  const productId = typeof product === "object" ? product?._id ?? product?.id : product;
  return productId == null ? "" : String(productId);
};
const isMosquitoNetProduct = (product) =>
  Boolean(product?.requiresSiteVisit) ||
  String(product?.productName || product?.name || "").toLowerCase().includes("mosquito net");

const STATUS_TONES = {
  neutral: { bg: "#f8fafc", color: "#475569", border: "#cbd5e1" },
  assigned: { bg: "rgba(14,138,126, 0.08)", color: "#0A6B62", border: "#0E8A7E" },
  inProgress: { bg: "#fff7ed", color: "#c2410c", border: "#fdba74" },
  completed: { bg: "#f0fdf4", color: "#15803d", border: "#86efac" },
  cancelled: { bg: "#fef2f2", color: "#b91c1c", border: "#fca5a5" },
  siteVisit: { bg: "#E8F0FE", color: "#1D4ED8", border: "#BFD3FB" },
  quote: { bg: "#F3EAFE", color: "#6D28D9", border: "#DCC8FA" },
};

const getStatusConfig = (theme, workflow) => {
  const definition = workflow?.displayStatus || workflow;
  const config = STATUS_TONES[definition?.tone] || STATUS_TONES.neutral;
  if (theme.palette.mode !== "dark") return { ...config, label: definition?.label || "" };

  return {
    ...config,
    bg: theme.palette.tint.primary,
    color: theme.palette.primary.light,
    border: theme.palette.primary.main,
    label: definition?.label || "",
  };
};

/** Formats ISO string into 12-hour IST time like "09:30 AM" */
const formatTime12 = (isoDate) => {
  if (!isoDate) return "--:--";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

/** Formats Date object into YYYY-MM-DD in Asia/Kolkata */
const toIstDateString = (d) => {
  const date = new Date(d);
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
};

const getVisitAddress = (visit) => visit?.address || visit?.order?.address || visit?.order?.addressId || {};
const getVisitArea = (visit) => {
  const address = getVisitAddress(visit);
  const area = [
    visit?.customer?.area,
    visit?.customer?.locality,
    visit?.customer?.address?.area,
    address?.area,
    address?.locality,
    address?.city,
  ].find((value) => typeof value === "string" && value.trim());
  return area ? area.trim() : "Unspecified area";
};
const flattenSearchValues = (value) => {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map(flattenSearchValues).join(" ");
  if (typeof value === "object") return Object.values(value).map(flattenSearchValues).join(" ");
  return String(value);
};
const getVisitStatusCodes = (visit) =>
  [
    visit?.order?.status,
    visit?.status,
    visit?.workflow?.currentStatus,
    visit?.installationStatus,
    visit?.installationScheduleStatus,
  ]
    .map((status) =>
      String(typeof status === "object" ? status?.code || status?.status || "" : status || "")
        .trim()
        .toUpperCase(),
    )
    .filter(Boolean);

export const OrderCalendar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const ordersRoute = location.pathname.startsWith("/admin/")
    ? ROUTES.ADMIN_ORDERS
    : location.pathname.startsWith("/staff/")
      ? ROUTES.STAFF_ORDERS
      : ROUTES.ORDERS;
  const theme = useTheme();
  const { notify } = useNotifier();
  const { canRead, canCreate, canUpdate } = usePermission();
  const canCreateOrder = canCreate(PERMISSION_MODULE.ORDERS);
  const canViewTechnicians = canRead(PERMISSION_MODULE.TECHNICIANS);
  const canViewProducts = canRead(PERMISSION_MODULE.PRODUCTS);
  const canReadPayments = canRead(PERMISSION_MODULE.PAYMENTS);
  const canReadAddresses = canRead(PERMISSION_MODULE.CUSTOMER_ADDRESSES);

  // View state: "WEEK" or "DAY"
  const [calendarView, setCalendarView] = useState("WEEK");

  // Selected date string in IST YYYY-MM-DD
  const [selectedDateStr, setSelectedDateStr] = useState(todayIstDate());

  // Month navigation for the mini calendar
  const [currentMonthDate, setCurrentMonthDate] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [visits, setVisits] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [products, setProducts] = useState([]);
  const [orderStatuses, setOrderStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const productsById = useMemo(
    () => Object.fromEntries(products.map((product) => [String(product._id), product])),
    [products],
  );
  const techniciansById = useMemo(
    () => new Map(technicians.map((technician) => [idOf(technician), technician])),
    [technicians],
  );
  const productOptions = useMemo(
    () =>
      products
        .filter((product) => product?._id)
        .slice()
        .sort((a, b) =>
          String(a.productName || a.name || "").localeCompare(String(b.productName || b.name || "")),
        ),
    [products],
  );

  // Filters
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [techFilter, setTechFilter] = useState("ALL");
  const [productFilter, setProductFilter] = useState([]);
  const [productMenuAnchor, setProductMenuAnchor] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [orderFormOpen, setOrderFormOpen] = useState(false);
  const [orderFormSchedule, setOrderFormSchedule] = useState({ serviceDate: selectedDateStr });
  const [expandedLocations, setExpandedLocations] = useState({});
  const [installationReportGenerating, setInstallationReportGenerating] = useState(false);
  const [installationReportDate, setInstallationReportDate] = useState(todayIstDate());
  const [installationReportTechnician, setInstallationReportTechnician] = useState("ALL");
  const selectedProducts = productOptions.filter((product) => productFilter.includes(String(product._id)));
  const hasMosquitoNetSelected = selectedProducts.some(isMosquitoNetProduct);
  const hasRegularProductSelected = selectedProducts.some((product) => !isMosquitoNetProduct(product));

  // Keep the task-list date aligned with the calendar's selected date.
  useEffect(() => {
    setInstallationReportDate(selectedDateStr);
  }, [selectedDateStr]);

  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();

  // Load calendar visits & metadata
  const loadData = async () => {
    setLoading(true);
    try {
      const [visitRes, techRes, prodRes, statusRes] = await Promise.all([
        listVisits({ limit: 400 }),
        canViewTechnicians ? listTechnicians({ limit: 100 }) : Promise.resolve({ data: [] }),
        canViewProducts ? listMaster("products", { limit: 1000 }) : Promise.resolve({ data: [] }),
        listOrderStatuses(),
      ]);
      setVisits(visitRes.items || visitRes.data || []);
      setTechnicians(techRes.data || techRes.items || []);
      setProducts(prodRes.data || []);
      setOrderStatuses(statusRes.data || statusRes.items || []);
    } catch (e) {
      notify(e?.message || "Failed to load calendar appointments.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered visits
  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (statusFilter !== "ALL" && v.workflow?.currentStatus !== statusFilter) return false;
      if (
        productFilter.length > 0 &&
        !productFilter.every((productId) =>
          (v.order?.items || []).some((item) => getItemProductId(item) === productId),
        )
      ) {
        return false;
      }
      if (techFilter !== "ALL") {
        const techId = v.technician?._id || v.technician;
        if (techFilter === "UNASSIGNED" && techId) return false;
        if (techFilter !== "UNASSIGNED" && techId !== techFilter) return false;
      }
      const term = search.trim().toLowerCase();
      if (term) {
        const searchableItems = (v.order?.items || []).map((item) => {
          const productId = getItemProductId(item);
          const productRef = item.productId ?? item.product;
          const product = {
            ...(productsById[productId] || {}),
            ...(productRef && typeof productRef === "object" ? productRef : {}),
          };
          return [
            product.productName,
            product.name,
            product.productCode,
            product.sku,
            item.productName,
            item.title,
            item.name,
            item.variantId,
            item.variant,
            item.variantName,
            item.variantLabel,
            item.variantCombination,
            item.attributes,
          ].map(flattenSearchValues).join(" ");
        });
        const technicianNames = [v.technician, v.installationTechnician].map((technicianRef) => {
          const technician =
            technicianRef && typeof technicianRef === "object"
              ? technicianRef
              : techniciansById.get(idOf(technicianRef));
          return technician?.name || technician?.fullName || "";
        });
        const searchText = [
          v.customer?.fullName,
          v.customer?.mobile,
          v.customer?.phone,
          v.customer?.email,
          v.order?.orderNumber,
          v.order?.status,
          v.notes,
          getVisitArea(v),
          flattenSearchValues(getVisitAddress(v)),
          ...technicianNames,
          ...searchableItems,
        ].filter(Boolean).join(" ").toLowerCase();
        if (!searchText.includes(term)) return false;
      }
      return true;
    });
  }, [visits, statusFilter, techFilter, productFilter, search, productsById, techniciansById]);

  const locationGroups = useMemo(() => {
    const groups = new Map();
    filteredVisits.forEach((visit) => {
      const area = getVisitArea(visit);
      const key = area.toLowerCase();
      if (!groups.has(key)) groups.set(key, { key, type: "Area", label: area, visits: [] });
      groups.get(key).visits.push(visit);
    });
    return Array.from(groups.values()).sort((a, b) => b.visits.length - a.visits.length || a.label.localeCompare(b.label));
  }, [filteredVisits]);

  const visitsByDateHour = useMemo(() => {
    const map = new Map();
    const hourFormatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      hourCycle: "h23",
    });
    filteredVisits.forEach((v) => {
      const dateKey = v.scheduledDate || "";
      if (!dateKey) return;
      let hour = Number.isInteger(v.scheduledHour) ? v.scheduledHour : null;
      if (hour === null && v.scheduledStart) {
        hour = Number(hourFormatter.format(new Date(v.scheduledStart)));
      }
      if (hour === null || Number.isNaN(hour)) return;
      const key = `${dateKey}|${hour}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(v);
    });
    return map;
  }, [filteredVisits]);

  const completedStatusCodes = useMemo(
    () =>
      new Set(
        orderStatuses
          .filter(
            (status) =>
              String(status.workflowGroup || "").toUpperCase() === "COMPLETED" ||
              String(status.code || "").toUpperCase() === "COMPLETED",
          )
          .map((status) => String(status.code || "").toUpperCase())
          .filter(Boolean),
      ),
    [orderStatuses],
  );
  const cancelledStatusCodes = useMemo(
    () =>
      new Set([
        "CANCELLED",
        "CANCELED",
        ...orderStatuses
          .filter((status) => status.isCancellation)
          .map((status) => String(status.code || "").toUpperCase()),
      ]),
    [orderStatuses],
  );
  const installationTaskRows = useMemo(() => {
    const selectedTechnician =
      installationReportTechnician === "ALL"
        ? null
        : techniciansById.get(installationReportTechnician);
    const selectedTechnicianName = String(
      selectedTechnician?.name || selectedTechnician?.technicianName || "",
    )
      .trim()
      .toLowerCase();

    return visits
      .filter((visit) => {
        const statusCodes = getVisitStatusCodes(visit);
        const assignedTechnician = visit.installationTechnician;
        const resolvedTechnician =
          techniciansById.get(idOf(assignedTechnician)) ||
          (typeof assignedTechnician === "object" ? assignedTechnician : null);
        const assignedTechnicianName = String(
          resolvedTechnician?.name || resolvedTechnician?.technicianName || "",
        )
          .trim()
          .toLowerCase();

        return (
          visit.installationScheduledDate === installationReportDate &&
          (installationReportTechnician === "ALL" ||
            idOf(visit.installationTechnician) === installationReportTechnician ||
            (selectedTechnicianName && assignedTechnicianName === selectedTechnicianName))
        );
      })
      .map((visit) => {
        const address = getVisitAddress(visit);
        const assignedTechnician = visit.installationTechnician;
        const technician =
          techniciansById.get(idOf(assignedTechnician)) ||
          (typeof assignedTechnician === "object" ? assignedTechnician : null);
        const addressText =
          typeof address === "string"
            ? address
            : [
                address.doorNo,
                address.apartmentName,
                address.buildingName,
                address.landmark,
                address.line1,
                address.line2,
                address.street,
                address.area || address.locality,
                address.city,
                address.state,
                address.pincode,
              ]
                .filter(Boolean)
                .join(", ");
        const product = Array.from(
          new Set(
            (visit.installationItems || visit.order?.items || [])
              .map((item) => {
                const productRef = item.productId || item.product;
                const productData =
                  productRef && typeof productRef === "object"
                    ? productRef
                    : productsById[idOf(productRef)];
                return (
                  item.description ||
                  item.title ||
                  item.productName ||
                  productData?.productName ||
                  productData?.name ||
                  item.serviceName
                );
              })
              .filter(Boolean),
          ),
        ).join(", ");
        const statusCodes = getVisitStatusCodes(visit);
        const cancelled = statusCodes.some((code) => cancelledStatusCodes.has(code));
        const sortAt = visit.installationScheduledStart
          ? Date.parse(visit.installationScheduledStart)
          : Number.POSITIVE_INFINITY;

        return {
          key: visit._id,
          sortAt: Number.isNaN(sortAt) ? Number.POSITIVE_INFINITY : sortAt,
          time: visit.installationTimeSlot || "Time not specified",
          address: addressText || "—",
          phone:
            visit.customer?.mobile ||
            visit.customer?.phoneNumber ||
            visit.customer?.phone ||
            "—",
          product: product || "—",
          technicianName:
            technician?.name || technician?.technicianName || technician?.fullName || "Unassigned",
          done:
            statusCodes.some(
              (code) => code === "COMPLETED" || completedStatusCodes.has(code),
            ) ||
            String(visit.workflow?.workflowGroup || "").toUpperCase() === "COMPLETED",
          cancelled,
        };
      })
      .sort((a, b) => a.sortAt - b.sortAt);
  }, [
    visits,
    installationReportDate,
    installationReportTechnician,
    productsById,
    techniciansById,
    completedStatusCodes,
    cancelledStatusCodes,
  ]);

  // Compute start of week (Sunday or Monday)
  const currentWeekDays = useMemo(() => {
    const cur = new Date(selectedDateStr);
    const dayOfWeek = cur.getDay(); // 0 is Sunday
    const startOfWeek = new Date(cur);
    startOfWeek.setDate(cur.getDate() - dayOfWeek);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dStr = toIstDateString(d);
      days.push({
        dateObj: d,
        dateStr: dStr,
        dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
        dayNum: d.getDate(),
        isToday: dStr === todayIstDate(),
        isSelected: dStr === selectedDateStr,
      });
    }
    return days;
  }, [selectedDateStr]);

  // Visits mapped by date
  const visitsByDate = useMemo(() => {
    const map = new Map();
    filteredVisits.forEach((v) => {
      if (!v.scheduledDate && !v.scheduledStart) return;
      const dStr = v.scheduledDate || toIstDateString(v.scheduledStart);
      if (!map.has(dStr)) map.set(dStr, []);
      map.get(dStr).push(v);
    });
    return map;
  }, [filteredVisits]);

  // Selected Day Visits
  const selectedDayVisits = useMemo(() => {
    return visitsByDate.get(selectedDateStr) || [];
  }, [visitsByDate, selectedDateStr]);

  // Calendar cells for 1/4 mini month picker
  const calendarCells = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayIndex; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) cells.push(day);
    return cells;
  }, [year, month]);

  const monthLabel = currentMonthDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    const focusDate = location.state?.focusDate;
    if (!focusDate) return;
    const focusDateString = String(focusDate).slice(0, 10);
    setSelectedDateStr(focusDateString);
    const focusedDate = new Date(`${focusDateString}T00:00:00`);
    if (!Number.isNaN(focusedDate.getTime())) {
      setCurrentMonthDate(new Date(focusedDate.getFullYear(), focusedDate.getMonth(), 1));
    }
  }, [location.state?.focusDate]);

  const handleGenerateInstallationTaskList = async () => {
    if (!installationTaskRows.length) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      notify("The print window was blocked. Allow pop-ups and try again.", "error");
      return;
    }

    setInstallationReportGenerating(true);
    try {
      await printInstallationTaskList({ rows: installationTaskRows, printWindow });
    } catch (error) {
      if (!printWindow.closed) printWindow.close();
      notify(error?.message || "Failed to download the installation task list.", "error");
    } finally {
      setInstallationReportGenerating(false);
    }
  };

  const handlePrevWeek = () => {
    const d = new Date(selectedDateStr);
    d.setDate(d.getDate() - 7);
    setSelectedDateStr(toIstDateString(d));
  };

  const handleNextWeek = () => {
    const d = new Date(selectedDateStr);
    d.setDate(d.getDate() + 7);
    setSelectedDateStr(toIstDateString(d));
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto", pb: 6 }}>
      {/* ============================================================== */}
      {/* TOP HEADER: Breadcrumbs, View Switcher, Date Controls           */}
      {/* ============================================================== */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { xs: "flex-start", md: "center" },
          justifyContent: "space-between",
          gap: 2,
          mb: 3,
        }}
      >
        <Typography variant="h2">
          Orders Calendar
        </Typography>

        <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap">
          {/* View switcher buttons */}
          <Box
            sx={{
              display: "flex",
              bgcolor: (t) => (t.palette.mode === "dark" ? "rgba(255,255,255,0.06)" : "action.hover"),
              p: 0.5,
              borderRadius: "10px",
            }}
          >
            <Button
              size="small"
              onClick={() => setCalendarView("DAY")}
              sx={{
                borderRadius: "8px",
                textTransform: "none",
                fontWeight: 700,
                fontSize: "13px",
                px: 2,
                bgcolor: calendarView === "DAY" ? "background.paper" : "transparent",
                color: calendarView === "DAY" ? "text.primary" : "text.secondary",
                boxShadow: calendarView === "DAY" ? "0 2px 6px rgba(0,0,0,0.08)" : "none",
              }}
            >
              Day
            </Button>
            <Button
              size="small"
              onClick={() => setCalendarView("WEEK")}
              sx={{
                borderRadius: "8px",
                textTransform: "none",
                fontWeight: 700,
                fontSize: "13px",
                px: 2,
                bgcolor: calendarView === "WEEK" ? "background.paper" : "transparent",
                color: calendarView === "WEEK" ? "text.primary" : "text.secondary",
                boxShadow: calendarView === "WEEK" ? "0 2px 6px rgba(0,0,0,0.08)" : "none",
              }}
            >
              Week
            </Button>
          </Box>

          <Button
            size="small"
            variant="outlined"
            onClick={() => setSelectedDateStr(todayIstDate())}
            sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 700 }}
          >
            Today
          </Button>

          <Stack direction="row" alignItems="center" spacing={0.5}>
            <IconButton size="small" onClick={handlePrevWeek} sx={{ border: 1, borderColor: "divider", borderRadius: "8px" }}>
              <ChevronLeft fontSize="small" />
            </IconButton>
            <IconButton size="small" onClick={handleNextWeek} sx={{ border: 1, borderColor: "divider", borderRadius: "8px" }}>
              <ChevronRight fontSize="small" />
            </IconButton>
          </Stack>

          {canCreateOrder ? <Button
            variant="contained"
            startIcon={<AddCircleOutline />}
            onClick={() => {
              setOrderFormSchedule({ serviceDate: selectedDateStr });
              setOrderFormOpen(true);
            }}
            sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 700, px: 2 }}
          >
            Schedule Order
          </Button> : null}
        </Stack>
      </Box>

      <Stack
        direction="row"
        spacing={1.25}
        flexWrap="wrap"
        alignItems="center"
        useFlexGap
        sx={{ mb: 2.5 }}
      >
        <TextField
          size="small"
          placeholder="Search orders, customers, products..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          InputProps={{ startAdornment: <SearchOutlined sx={{ mr: 1, color: "text.secondary", fontSize: 19 }} /> }}
          sx={{
            flex: "1 1 200px",
            maxWidth: { sm: 320 },
            mr: 1.5,
            "& .MuiOutlinedInput-root": { borderRadius: "10px", bgcolor: "background.paper", fontSize: "0.85rem" },
          }}
        />
        
        <TextField
          select
          size="small"
          label="Status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          sx={{ width: 170, "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
        >
          <MenuItem value="ALL">All Statuses</MenuItem>
          {orderStatuses.filter((status) => status.trackingSteps?.length).map((status) => (
            <MenuItem key={status.code} value={status.code}>{status.label}</MenuItem>
          ))}
        </TextField>
        {canViewTechnicians ? (
          <TextField
            select
            size="small"
            label="Technician"
            value={techFilter}
            onChange={(event) => setTechFilter(event.target.value)}
            sx={{ width: 190, "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
          >
            <MenuItem value="ALL">All Technicians</MenuItem>
            <MenuItem value="UNASSIGNED">Unassigned Only</MenuItem>
            {technicians.map((technician) => (
              <MenuItem key={technician._id} value={technician._id}>{technician.name}</MenuItem>
            ))}
          </TextField>
        ) : null}
        {canViewProducts ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<TuneOutlined sx={{ fontSize: 16, color: "primary.main" }} />}
            onClick={(event) => setProductMenuAnchor(event.currentTarget)}
            sx={{
              borderRadius: "10px",
              px: 1.75,
              py: 0.85,
              textTransform: "none",
              fontWeight: 650,
              bgcolor: "background.paper",
              color: productFilter.length ? "primary.main" : "text.primary",
              borderColor: productFilter.length ? "primary.main" : theme.palette.divider,
              whiteSpace: "nowrap",
            }}
          >
            {!productFilter.length
              ? "Product Filter"
              : selectedProducts.length === 1
                ? selectedProducts[0]?.productName || selectedProducts[0]?.name || "Product Filter"
                : `${selectedProducts.length} Products`}
          </Button>
        ) : null}
        {(search || statusFilter !== "ALL" || techFilter !== "ALL" || productFilter.length > 0) ? (
          <Button
            size="small"
            startIcon={<FilterAltOff fontSize="small" />}
            onClick={() => { setSearch(""); setStatusFilter("ALL"); setTechFilter("ALL"); setProductFilter([]); }}
            sx={{ textTransform: "none", fontWeight: 700, color: "primary.main", whiteSpace: "nowrap" }}
          >
            Clear filters
          </Button>
        ) : null}
        <Tooltip title="Refresh calendar">
          <IconButton
            onClick={loadData}
            size="small"
            aria-label="Refresh calendar"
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

      {/* ============================================================== */}
      {/* MAIN TWO-COLUMN SPLIT: 1/4 Left Sidebar & 3/4 Main Calendar     */}
      {/* ============================================================== */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "320px 1fr" },
          gap: 3,
          alignItems: "start",
        }}
      >
        {/* 1/4 LEFT COLUMN */}
        <Stack spacing={3}>
          {/* Mini Month Calendar */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: "16px",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
            }}
          >
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Typography fontWeight={700} fontSize="14px">
                {monthLabel}
              </Typography>
              <Stack direction="row" spacing={0.5}>
                <IconButton
                  size="small"
                  onClick={() => setCurrentMonthDate(new Date(year, month - 1, 1))}
                  sx={{ width: 28, height: 28 }}
                >
                  <ChevronLeft fontSize="small" />
                </IconButton>
                <IconButton
                  size="small"
                  onClick={() => setCurrentMonthDate(new Date(year, month + 1, 1))}
                  sx={{ width: 28, height: 28 }}
                >
                  <ChevronRight fontSize="small" />
                </IconButton>
              </Stack>
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5, mb: 1, textAlign: "center" }}>
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                <Typography key={i} variant="caption" color="text.secondary" fontWeight={700}>
                  {d}
                </Typography>
              ))}
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5 }}>
              {calendarCells.map((dayNum, idx) => {
                if (!dayNum) return <Box key={`blank-${idx}`} sx={{ height: 32 }} />;
                const cellDateStr = `${year}-${pad2(month + 1)}-${pad2(dayNum)}`;
                const isSelected = cellDateStr === selectedDateStr;
                const isToday = cellDateStr === todayIstDate();
                const count = (visitsByDate.get(cellDateStr) || []).length;

                return (
                  <Box
                    key={cellDateStr}
                    onClick={() => setSelectedDateStr(cellDateStr)}
                    sx={{
                      height: 32,
                      borderRadius: "8px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      fontSize: "12px",
                      fontWeight: isSelected || isToday ? 700 : 500,
                      bgcolor: isSelected ? "primary.main" : isToday ? "rgba(14,138,126,0.1)" : "transparent",
                      color: isSelected ? "#ffffff" : isToday ? "primary.main" : "text.primary",
                      "&:hover": { bgcolor: isSelected ? "primary.dark" : "action.hover" },
                    }}
                  >
                    {dayNum}
                    {count > 0 && (
                      <Box
                        sx={{
                          width: 4,
                          height: 4,
                          borderRadius: "50%",
                          bgcolor: isSelected ? "#ffffff" : "primary.main",
                          mt: 0.2,
                        }}
                      />
                    )}
                  </Box>
                );
              })}
            </Box>
          </Box>
          <Box
            sx={{
              width: "100%",
              p: 2,
              borderRadius: "16px",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="flex-start"
              spacing={1}
              sx={{ mb: 1.5 }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 750, lineHeight: 1.25 }}>
                  Area-wise Customer Grouping
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Group orders by area for route planning.
                </Typography>
              </Box>
              <Chip
                size="small"
                label={`${locationGroups.length} ${locationGroups.length === 1 ? "area" : "areas"}`}
                variant="outlined"
                sx={{ flexShrink: 0 }}
              />
            </Stack>
            {locationGroups.length ? (
              <Stack spacing={0.75}>
                {locationGroups.map((group) => {
                  const expanded = Boolean(expandedLocations[group.key]);
                  return (
                    <Box
                      key={group.key}
                      sx={{
                        border: 1,
                        borderColor: "divider",
                        borderRadius: "10px",
                        overflow: "hidden",
                      }}
                    >
                      <Button
                        fullWidth
                        onClick={() =>
                          setExpandedLocations((current) => ({
                            ...current,
                            [group.key]: !expanded,
                          }))
                        }
                        endIcon={expanded ? <ExpandLess /> : <ExpandMore />}
                        sx={{
                          justifyContent: "space-between",
                          px: 1.25,
                          py: 0.9,
                          color: "text.primary",
                          textTransform: "none",
                        }}
                      >
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                          <LocationOnOutlined sx={{ color: "primary.main", fontSize: 19 }} />
                          <Box sx={{ minWidth: 0, textAlign: "left" }}>
                            <Typography variant="body2" fontWeight={750} noWrap>
                              {group.label}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {group.type} · {group.visits.length} {group.visits.length === 1 ? "order" : "orders"}
                            </Typography>
                          </Box>
                        </Stack>
                      </Button>
                      {expanded ? (
                        <Stack sx={{ px: 1.5, pb: 1 }} spacing={0.5}>
                          {group.visits.map((visit) => (
                            <Button
                              key={visit._id}
                              size="small"
                              onClick={() => setSelectedVisit(visit)}
                              sx={{
                                justifyContent: "flex-start",
                                textTransform: "none",
                                color: "text.secondary",
                              }}
                            >
                              {visit.order?.orderNumber || "Order"} · {visit.customer?.fullName || "Customer"}
                            </Button>
                          ))}
                        </Stack>
                      ) : null}
                    </Box>
                  );
                })}
              </Stack>
            ) : null}
          </Box>
          {canViewTechnicians && canReadAddresses ? (
            <Box
              sx={{
                mt: 1.25,
                p: 1.75,
                borderRadius: "16px",
                bgcolor: "background.paper",
                border: 1,
                borderColor: "divider",
              }}
            >
              <Stack spacing={1.25}>
                <Typography variant="subtitle2" sx={{ fontWeight: 750 }}>
                  Installation Task List
                </Typography>
                <TextField
                  label="Date"
                  type="date"
                  size="small"
                  required
                  fullWidth
                  value={installationReportDate}
                  onChange={(event) => setInstallationReportDate(event.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  select
                  label="Technician (optional)"
                  size="small"
                  fullWidth
                  value={installationReportTechnician}
                  onChange={(event) => setInstallationReportTechnician(event.target.value)}
                >
                  <MenuItem value="ALL">All technicians</MenuItem>
                  {technicians.map((technician) => (
                    <MenuItem key={idOf(technician)} value={idOf(technician)}>
                      {technician.name || "Technician"}
                    </MenuItem>
                  ))}
                </TextField>
                <Button
                  fullWidth
                  variant="contained"
                  size="small"
                  startIcon={<DownloadOutlined />}
                  disabled={loading || installationReportGenerating || !installationTaskRows.length}
                  onClick={handleGenerateInstallationTaskList}
                  sx={{ textTransform: "none" }}
                >
                  {installationReportGenerating ? "Preparing..." : "Download Task List"}
                </Button>
              </Stack>
            </Box>
          ) : null}
        </Stack>

        {/* 3/4 RIGHT COLUMN: TIME GRID SCHEDULER */}
        <Stack spacing={1.5} sx={{ minWidth: 0, display: { xs: "block", lg: "contents" } }}>
          <Box
            sx={{
              borderRadius: "16px",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              overflow: "hidden",
            }}
          >
          <Box sx={{ maxHeight: 786, overflowY: "auto" }}>
            {/* Week Days Header Row */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: calendarView === "WEEK" ? "70px repeat(7, 1fr)" : "70px 1fr",
                position: "sticky",
                top: 0,
                // Keep the sticky day header above appointment cards while the
                // time grid scrolls underneath it.
                zIndex: 4,
                borderBottom: 1,
                borderColor: "divider",
                bgcolor: "background.default",
              }}
            >
              <Box sx={{ p: 2, borderRight: 1, borderColor: "divider" }} />
              {(calendarView === "WEEK"
                ? currentWeekDays
                : currentWeekDays.filter((d) => d.dateStr === selectedDateStr)
              ).map((day) => (
                <Box
                  key={day.dateStr}
                  onClick={() => setSelectedDateStr(day.dateStr)}
                  sx={{
                    p: 1.5,
                    textAlign: "center",
                    cursor: "pointer",
                    borderRight: 1,
                    borderColor: "divider",
                    bgcolor: day.isSelected ? "rgba(14,138,126,0.06)" : "transparent",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                    {day.dayName}
                  </Typography>
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      mx: "auto",
                      mt: 0.5,
                      display: "grid",
                      placeItems: "center",
                      bgcolor: day.isToday ? "primary.main" : "transparent",
                      color: day.isToday ? "#ffffff" : "text.primary",
                      fontWeight: 700,
                      fontSize: "14px",
                    }}
                  >
                    {day.dayNum}
                  </Box>
                </Box>
              ))}
            </Box>

            {/* Time Slots Grid Rows */}
            {HOURS.map((hour) => {
              const hourLabel = `${hour % 12 || 12} ${hour >= 12 ? "PM" : "AM"}`;
              const activeDays = calendarView === "WEEK"
                ? currentWeekDays
                : currentWeekDays.filter((d) => d.dateStr === selectedDateStr);

              return (
                <Box
                  key={hour}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: calendarView === "WEEK" ? "70px repeat(7, 1fr)" : "70px 1fr",
                    borderBottom: 1,
                    borderColor: "divider",
                    minHeight: 76,
                  }}
                >
                  {/* Hour label */}
                  <Box
                    sx={{
                      p: 1,
                      borderRight: 1,
                      borderColor: "divider",
                      textAlign: "right",
                      color: "text.secondary",
                      fontSize: "11px",
                      fontWeight: 600,
                    }}
                  >
                    {hourLabel}
                  </Box>

                  {/* Day cell slots */}
                  {activeDays.map((day) => {
                    const hourVisits = visitsByDateHour.get(`${day.dateStr}|${hour}`) || [];

                    return (
                      <Box
                        key={`${day.dateStr}-${hour}`}
                        sx={{
                          borderRight: 1,
                          borderColor: "divider",
                          minWidth: 0,
                            position: "relative",
                          p: 0.75,
                          cursor: "default",
                          bgcolor: day.isSelected ? "rgba(14,138,126,0.02)" : "transparent",
                          "&:hover": {
                            bgcolor: "transparent",
                          },
                        }}
                      >
                        {hourVisits.map((visit, visitIndex) => {
                          const statusCfg = getStatusConfig(theme, visit.workflow);
                          const parsedDurationMinutes = visit.scheduledStart && visit.scheduledEnd
                            ? (Date.parse(visit.scheduledEnd) - Date.parse(visit.scheduledStart)) / 60000
                            : NaN;
                          const durationMinutes = Number.isFinite(parsedDurationMinutes)
                            ? Math.max(60, parsedDurationMinutes)
                            : 60;
                          return (
                            <Box
                              key={visit._id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedVisit(visit);
                              }}
                              onDoubleClick={(e) => e.stopPropagation()}
                              sx={{
                                width: "auto",
                                minWidth: 0,
                                height: `calc(${durationMinutes / 60} * 100% - 12px)`,
                                boxSizing: "border-box",
                                p: 1,
                                margin: 0,
                                position: "absolute",
                                top: 6,
                                left: `calc(${(visitIndex * 100) / hourVisits.length}% + 6px)`,
                                width: `calc(${100 / hourVisits.length}% - 12px)`,
                                right: "auto",
                                borderRadius: "8px",
                                bgcolor: statusCfg.bg,
                                border: 1,
                                borderColor: statusCfg.border,
                                cursor: "pointer",
                                zIndex: 2,
                                transition: "transform 150ms ease",
                                "&:hover": {
                                  transform: "translateY(-2px)",
                                  boxShadow: "0 4px 10px rgba(0,0,0,0.06)",
                                },
                              }}
                            >
                              <Typography fontWeight={700} fontSize="12px" color={statusCfg.color} noWrap>
                                {visit.order?.orderNumber || "ORDER"}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" display="block" noWrap>
                                {visit.customer?.fullName || "Customer"}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" display="block">
                                {visit.timeSlot || `${hour % 12 || 12}:00`}
                              </Typography>
                            </Box>
                          );
                        })}
                      </Box>
                    );
                  })}
                </Box>
              );
            })}
          </Box>
          </Box>
          <Menu
            anchorEl={productMenuAnchor}
            open={canViewProducts && Boolean(productMenuAnchor)}
            onClose={() => setProductMenuAnchor(null)}
          >
            <MenuItem
               selected={!productFilter.length}
              onClick={() => {
                 setProductFilter([]);
                setProductMenuAnchor(null);
              }}
            >
               <Checkbox size="small" checked={!productFilter.length} sx={{ p: 0.25, mr: 0.75 }} />
              All Products
            </MenuItem>
            {productOptions.map((product) => (
              <MenuItem
                key={product._id}
                 selected={productFilter.includes(String(product._id))}
                 disabled={isMosquitoNetProduct(product) ? hasRegularProductSelected : hasMosquitoNetSelected}
                onClick={() => {
                   const productId = String(product._id);
                   setProductFilter((current) => current.includes(productId)
                     ? current.filter((id) => id !== productId)
                     : [...current, productId]);
                }}
              >
                 <Checkbox size="small" checked={productFilter.includes(String(product._id))} sx={{ p: 0.25, mr: 0.75 }} />
                {product.productName || product.name || "Product"}
              </MenuItem>
            ))}
          </Menu>
        </Stack>
      </Box>

      {/* Order Details & Dispatch Drawer */}
      {Boolean(selectedVisit) && (
        <Suspense fallback={null}>
          <OrderDetailsDrawer
            visit={selectedVisit}
            open={Boolean(selectedVisit)}
            onClose={() => setSelectedVisit(null)}
            refresh={loadData}
            lookups={{ products: productsById }}
            canWrite={canUpdate(PERMISSION_MODULE.ORDERS)}
            canReadInvoices={canRead(PERMISSION_MODULE.INVOICES)}
            canWriteInvoices={canCreate(PERMISSION_MODULE.INVOICES)}
            canReadPayments={canReadPayments}
            canCreatePayments={canCreate(PERMISSION_MODULE.PAYMENTS)}
            canUpdatePayments={canUpdate(PERMISSION_MODULE.PAYMENTS)}
            canReadRefunds={canRead(PERMISSION_MODULE.REFUNDS)}
            canUpdateRefunds={canUpdate(PERMISSION_MODULE.REFUNDS)}
            canReadTechnicians={canViewTechnicians}
            canReadAddresses={canRead(PERMISSION_MODULE.CUSTOMER_ADDRESSES)}
          />
        </Suspense>
      )}

      {orderFormOpen ? (
        <Suspense fallback={null}>
          <OrderBooking
            initialSchedule={orderFormSchedule}
            onOrderCompleted={() => {
              setOrderFormOpen(false);
              loadData();
              navigate(ordersRoute);
            }}
            onCancel={() => setOrderFormOpen(false)}
          />
        </Suspense>
      ) : null}
    </Box>
  );
};

export default OrderCalendar;
