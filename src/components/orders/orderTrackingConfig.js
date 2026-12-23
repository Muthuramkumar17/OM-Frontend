/**
 * @file orderTrackingConfig.js
 * @description Shared theme-aligned status metadata, product visual mapping,
 *   lookup helpers, and order progress computation for Orders.jsx & OrderDetailsDrawer.jsx.
 */
import CancelOutlined from "@mui/icons-material/CancelOutlined";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import CleaningServicesOutlined from "@mui/icons-material/CleaningServicesOutlined";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import HandymanOutlined from "@mui/icons-material/HandymanOutlined";
import HourglassTopOutlined from "@mui/icons-material/HourglassTopOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import LocationSearchingOutlined from "@mui/icons-material/LocationSearchingOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import RequestQuoteOutlined from "@mui/icons-material/RequestQuoteOutlined";
import VerifiedOutlined from "@mui/icons-material/VerifiedOutlined";

import { resolveApiAssetUrl } from "../../services/api.js";
import { formatSlotTime } from "../../utils/format.js";
import hangerImage from "../../assets/products/Hanger.webp";
import mosquitoNetImage from "../../assets/products/Mosquito_Net.webp";
import shoeRackImage from "../../assets/products/Shoe_Rack.webp";

export const ORDER_DURATION_MINUTES = 120;

const STATUS_ICONS = {
  document: DescriptionOutlined,
  receipt: ReceiptLongOutlined,
  pending: HourglassTopOutlined,
  location: LocationSearchingOutlined,
  quote: RequestQuoteOutlined,
  verified: VerifiedOutlined,
  technician: EngineeringOutlined,
  progress: LocalShippingOutlined,
  completed: CheckCircleOutlined,
  cancelled: CancelOutlined,
  payment_pending: HourglassTopOutlined,
  refund_pending: HourglassTopOutlined,
  refund_completed: CheckCircleOutlined,
};

/** Resolves status labels from backend definitions and colors from the active theme. */
export const getStatusThemeMeta = (theme, status, statusDefinitions = []) => {
  const key = String(status || "").toUpperCase();
  const definition = statusDefinitions.find((item) => item.code === key);
  // PAYMENT_PENDING is a normal order-workflow state emitted by the backend
  // after completion when an outstanding balance remains. Only cancelled
  // orders with an actual refund use the refund wording.
  const isRefundPending = key === "REFUND_PENDING" || String(definition?.label || "").toUpperCase() === "REFUND PENDING";
  const isRefundCompleted = key === "REFUND_COMPLETED" || String(definition?.label || "").toUpperCase() === "REFUND COMPLETED";
  const tones = theme?.palette?.statusTones || {};
  const tone = isRefundPending
    ? {
        bg: "#e0f2fe",
        color: "#0369a1",
        border: "#7dd3fc",
      }
    : isRefundCompleted
      ? { bg: "#dbeafe", color: "#1d4ed8", border: "#93c5fd" }
    : tones[definition?.tone] || tones.DEFAULT || {
    bg: "#f1f5f9",
    color: "#475569",
    border: "#cbd5e1",
  };
  return {
    label: isRefundPending ? "Refund Pending" : isRefundCompleted ? "Refund Completed" : definition?.label || (key ? key.replace(/_/g, " ") : "Unknown status"),
    bg: tone.bg,
    color: tone.color,
    border: tone.border,
    Icon: isRefundPending ? STATUS_ICONS.refund_pending : isRefundCompleted ? STATUS_ICONS.refund_completed : STATUS_ICONS[definition?.icon] || EditNoteOutlined,
  };
};

/** Maps product metadata to its image stored on the product record. */
export const getProductVisual = (productName = "", theme = null, imageUrl = null) => {
  const lower = String(productName).toLowerCase();
  const uploadedImage = resolveApiAssetUrl(imageUrl);
  const primary = theme?.palette?.primary?.main || "#0E8A7E";
  const secondary = theme?.palette?.secondary?.dark || "#f57c00";
  const info = theme?.palette?.info?.main || "#0277bd";

  if (lower.includes("hanger")) {
    return { image: uploadedImage || hangerImage, fallbackImage: hangerImage, Icon: Inventory2Outlined, accent: primary, bg: "rgba(14,138,126, 0.1)" };
  }
  if (lower.includes("shoe")) {
    return { image: uploadedImage || shoeRackImage, fallbackImage: shoeRackImage, Icon: Inventory2Outlined, accent: secondary, bg: "rgba(255, 152, 0, 0.12)" };
  }
  if (lower.includes("mosquito")) {
    return { image: uploadedImage || mosquitoNetImage, fallbackImage: mosquitoNetImage, Icon: HandymanOutlined, accent: info, bg: "rgba(2, 119, 189, 0.1)" };
  }
  if (lower.includes("clean")) {
    return { image: uploadedImage, fallbackImage: null, Icon: CleaningServicesOutlined, accent: primary, bg: "rgba(14,138,126, 0.1)" };
  }
  return { image: uploadedImage, fallbackImage: null, Icon: Inventory2Outlined, accent: primary, bg: "rgba(14,138,126, 0.1)" };
};

export const handleProductImageError = (event, fallbackImage) => {
  const image = event.currentTarget;
  if (fallbackImage && image.getAttribute("src") !== fallbackImage) {
    image.setAttribute("src", fallbackImage);
    return;
  }
  image.style.visibility = "hidden";
};

export const formatShortDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatSlotTimeLabel = (slot) => {
  if (!slot) return "";
  if (slot.name) return slot.name;
  if (slot.startTime && slot.endTime) return `${formatSlotTime(slot.startTime)} – ${formatSlotTime(slot.endTime)}`;
  return formatSlotTime(slot.startTime);
};

export const refId = (val) => {
  if (!val) return "";
  if (typeof val === "string") return val;
  return String(val._id || val.id || "");
};

export const formatVariantLabel = (variant, attributes = {}, attributeValues = {}) => {
  if (!variant) return "Standard";
  if (Array.isArray(variant.variantCombination) && variant.variantCombination.length) {
    const label = variant.variantCombination
      .map((entry) => {
        const attributeRef = entry?.attributeId;
        const valueRef = entry?.valueId;
        const attribute =
          attributeRef && typeof attributeRef === "object"
            ? attributeRef
            : attributes[refId(attributeRef)];
        const value =
          valueRef && typeof valueRef === "object"
            ? valueRef
            : attributeValues[refId(valueRef)];
        const attributeName = attribute?.attributeName || entry?.attributeName;
        const valueName = value?.value || value?.name || entry?.value;
        if (attributeName && valueName) return `${attributeName}: ${valueName}`;
        return valueName || "";
      })
      .filter(Boolean)
      .join(" · ");
    return label || variant.displayName || variant.variantName || variant.name || "Standard";
  }
  return variant.displayName || variant.variantName || variant.name || "Standard";
};

/** Adapts the backend workflow snapshot for presentation without deriving state. */
export const renderBackendWorkflowProgress = (workflow) => {
  if (!workflow || !Array.isArray(workflow.steps)) {
    return null;
  }
  const backendSteps = workflow.steps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));
  const technicianIndex = backendSteps.findIndex((step) =>
    /technician/i.test(`${step.code || ""} ${step.label || ""}`),
  );
  const inProgressIndex = backendSteps.findIndex((step) =>
    /in[ _-]?progress/i.test(`${step.code || ""} ${step.label || ""}`),
  );
  if (inProgressIndex >= 0 && technicianIndex < 0) {
    backendSteps.splice(inProgressIndex, 0, {
      code: "TECHNICIAN",
      label: "Technician",
      shortLabel: "Technician",
      icon: "technician",
      date: null,
      isCompleted: Boolean(backendSteps[inProgressIndex]?.isCompleted || backendSteps[inProgressIndex]?.isCurrent),
      isCurrent: false,
      isPending: !Boolean(backendSteps[inProgressIndex]?.isCompleted || backendSteps[inProgressIndex]?.isCurrent),
    });
  }
  const steps = backendSteps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));
  const currentIndex = steps.findIndex((step) => step.isCurrent);
  const progressPercent = steps.length > 1 && currentIndex >= 0
    ? (currentIndex / (steps.length - 1)) * 100
    : workflow.progressPercent;
  return {
    steps: steps.map((step, index) => ({
      key: step.code,
      stepNumber: index + 1,
      label: step.label,
      shortLabel: step.shortLabel,
      date: step.date,
      isCompleted: Boolean(step.isCompleted),
      isCurrent: Boolean(step.isCurrent),
      isPending: Boolean(step.isPending),
      Icon: STATUS_ICONS[step.icon] || EditNoteOutlined,
    })),
    isCancelled: Boolean(workflow.isCancelled),
    progressPercent,
    status: workflow.currentStatus,
  };
};
