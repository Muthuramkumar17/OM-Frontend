/**
 * @file format.js
 * @description Currency, date/time, path reads, and humanized enum labels.
 */
import { APP } from "../constants/Content.js";

const INR = new Intl.NumberFormat(APP.LOCALE, {
  style: "currency",
  currency: APP.CURRENCY,
  maximumFractionDigits: 2,
});

const CASE_SENSITIVE_FIELDS = new Set([
  "email",
  "password",
  "temporaryPassword",
  "mobile",
  "alternateMobile",
  "phone",
  "pincode",
  "hsnSac",
  "imageUrl",
  "website",
  "upiId",
  "gstin",
  "pan",
  "cinNumber",
  "accountNumber",
  "ifscCode",
  "invoicePrefix",
  "productCode",
  "technicianCode",
  "customerCode",
  "orderNumber",
  "paymentNumber",
  "invoiceNumber",
  "checkoutSubmissionId",
  "transactionReference",
  "transactionRef",
  "code",
  "status",
  "type",
  "flow",
  "source",
  "tone",
  "icon",
  "color",
  "key",
  "action",
  "entity",
  "ip",
  "userAgent",
  "label",
  "value",
  "methodName",
  "paymentMethod",
  "paymentType",
  "refundStatus",
  "workflowGroup",
  "workflowAction",
  "scheduleGroupKey",
  "startTime",
  "endTime",
  "preferredStartTime",
  "preferredEndTime",
  "siteVisitStartTime",
  "siteVisitEndTime",
  "installationStartTime",
  "installationEndTime",
]);

/** Capitalizes the first letter of each word and lowercases the rest. */
export const formatWords = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/(^|[^\p{L}\p{N}])(\p{L})/gu, (_match, separator, letter) =>
      `${separator}${letter.toUpperCase()}`,
    );

/** Formats an ordinary manually entered text field while preserving case-sensitive values. */
export const formatTextField = (fieldName, value, preserveCase = false) =>
  preserveCase || CASE_SENSITIVE_FIELDS.has(fieldName)
    ? value
    : formatWords(value);

/** Formats a number as Indian rupees. */
export const formatCurrency = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  return INR.format(Number(value));
};

/** Returns today's calendar date in Asia/Kolkata as YYYY-MM-DD. */
export const todayIstDate = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: APP.TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

/** Formats an instant in Asia/Kolkata as a date. */
export const formatDate = (value) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat(APP.LOCALE, {
    timeZone: APP.TIMEZONE,
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(new Date(value));
};

/** Formats an instant in Asia/Kolkata as a time. */
export const formatTime = (value) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat(APP.LOCALE, {
    timeZone: APP.TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
};

/** Formats a local HH:mm slot value as a convenient 12-hour time. */
export const formatSlotTime = (value) => {
  if (!value) return "";
  const match = String(value).trim().match(/^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i);
  if (!match) return String(value);

  let hour = Number(match[1]);
  const minute = match[2];
  const meridiem = match[3]?.toUpperCase();
  if (meridiem) {
    hour = hour % 12 + (meridiem === "PM" ? 12 : 0);
  }
  if (hour > 23) return String(value);

  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? "PM" : "AM"}`;
};

/** Formats an instant in Asia/Kolkata as date and time. */
export const formatDateTime = (value) => {
  if (!value) return "—";
  return `${formatDate(value)} ${formatTime(value)}`;
};

/** Turns SITE_VISIT_PENDING into "Site Visit Pending". */
export const humanize = (code) => {
  if (code === true) return "Yes";
  if (code === false) return "No";
  if (code === null || code === undefined || code === "") return "—";
  return String(code)
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
};

/** Reads a dotted path from an object. */
export const getByPath = (row, path) => {
  if (!path) return row;
  return path.split(".").reduce((acc, key) => (acc == null ? acc : acc[key]), row);
};

/** Extracts a document id from a ref or populated object. */
export const idOf = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
};

/** Maps API rows to select options. */
export const toOptions = (rows = [], labelKey = "name", valueKey = "_id") =>
  rows.map((row) => ({
    value: String(row[valueKey] || row._id || row.id || row.value),
    label: row[labelKey] || row.roleName || row.name || row.fullName || row.email || row.code || String(row._id),
    code: row.code,
    pricingBasis: row.pricingBasis,
    requiresSiteVisit: row.requiresSiteVisit,
    ...row,
  }));

export default {
  formatCurrency,
  formatDate,
  formatTime,
  formatSlotTime,
  formatDateTime,
  humanize,
  getByPath,
  idOf,
  toOptions,
};
