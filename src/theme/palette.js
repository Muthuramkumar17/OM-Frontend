/**
 * @file palette.js
 * @description "Jolly Fresh" light and dark palettes, brand tokens, and status-tone map.
 * Brand teal is anchored to the Jolly logo; a warm amber accent adds energy.
 * Every key consumed by existing components is preserved.
 */
import { alpha } from "@mui/material/styles";

export const BRAND = {
  main: "#0E8A7E",
  dark: "#0A6B62",
  light: "#4FBFB2",
  rgb: "14, 138, 126",
};

const STATUS_TONES_LIGHT = {
  neutral:            { bg: "#F1F4F6", color: "#46575D", border: "#D5DDE1" },
  siteVisit:          { bg: "#E8F0FE", color: "#1D4ED8", border: "#BFD3FB" },
  quote:              { bg: "#F3EAFE", color: "#6D28D9", border: "#DCC8FA" },
  assigned:           { bg: "#E3F2FD", color: "#0B6AA8", border: "#B3D9F2" },
  inProgress:         { bg: "#FFF1DB", color: "#B45309", border: "#F7D49C" },
  completed:          { bg: "#E0F6EA", color: "#0F7A4F", border: "#A8E0C3" },
  cancelled:          { bg: "#FDE8E8", color: "#B42323", border: "#F5BCBC" },
  PENDING:            { bg: "#F1F4F6", color: "#46575D", border: "#D5DDE1" },
  DRAFT:              { bg: "#F1F4F6", color: "#46575D", border: "#D5DDE1" },
  SITE_VISIT:         { bg: "#E8F0FE", color: "#1D4ED8", border: "#BFD3FB" },
  SITE_VISIT_PENDING: { bg: "#E8F0FE", color: "#1D4ED8", border: "#BFD3FB" },
  QUOTED:             { bg: "#F3EAFE", color: "#6D28D9", border: "#DCC8FA" },
  ASSIGNED:           { bg: "#E3F2FD", color: "#0B6AA8", border: "#B3D9F2" },
  IN_PROGRESS:        { bg: "#FFF1DB", color: "#B45309", border: "#F7D49C" },
  COMPLETED:          { bg: "#E0F6EA", color: "#0F7A4F", border: "#A8E0C3" },
  AVAILABLE:          { bg: "#E0F6EA", color: "#0F7A4F", border: "#A8E0C3" },
  UNAVAILABLE:        { bg: "#F1F4F6", color: "#5E7077", border: "#D5DDE1" },
  CANCELLED:          { bg: "#FDE8E8", color: "#B42323", border: "#F5BCBC" },
  REFUND_PENDING:     { bg: "#E0F2FE", color: "#0369A1", border: "#7DD3FC" },
  REFUND_COMPLETED:   { bg: "#DBEAFE", color: "#1D4ED8", border: "#93C5FD" },
  RELEASED:           { bg: "#F1F4F6", color: "#5E7077", border: "#D5DDE1" },
  DEFAULT:            { bg: "#F1F4F6", color: "#5E7077", border: "#D5DDE1" },
};

const STATUS_TONES_DARK = {
  neutral:            { bg: "#1B2726", color: "#C4D2CF", border: "#2B3C3A" },
  siteVisit:          { bg: "#172B4D", color: "#9DC0FF", border: "#244B8F" },
  quote:              { bg: "#2E1B52", color: "#D8C4FA", border: "#573299" },
  assigned:           { bg: "#0C3350", color: "#8CCBF2", border: "#175E8F" },
  inProgress:         { bg: "#432A0A", color: "#F7C97A", border: "#7A4E10" },
  completed:          { bg: "#0D3B29", color: "#7FDDAA", border: "#17674A" },
  cancelled:          { bg: "#451616", color: "#F4B1B1", border: "#7F2626" },
  PENDING:            { bg: "#1B2726", color: "#C4D2CF", border: "#2B3C3A" },
  DRAFT:              { bg: "#1B2726", color: "#C4D2CF", border: "#2B3C3A" },
  SITE_VISIT:         { bg: "#172B4D", color: "#9DC0FF", border: "#244B8F" },
  SITE_VISIT_PENDING: { bg: "#172B4D", color: "#9DC0FF", border: "#244B8F" },
  QUOTED:             { bg: "#2E1B52", color: "#D8C4FA", border: "#573299" },
  ASSIGNED:           { bg: "#0C3350", color: "#8CCBF2", border: "#175E8F" },
  IN_PROGRESS:        { bg: "#432A0A", color: "#F7C97A", border: "#7A4E10" },
  COMPLETED:          { bg: "#0D3B29", color: "#7FDDAA", border: "#17674A" },
  AVAILABLE:          { bg: "#0D3B29", color: "#7FDDAA", border: "#17674A" },
  UNAVAILABLE:        { bg: "#1B2726", color: "#9DB0AD", border: "#2B3C3A" },
  CANCELLED:          { bg: "#451616", color: "#F4B1B1", border: "#7F2626" },
  REFUND_PENDING:     { bg: "#082F49", color: "#7DD3FC", border: "#0369A1" },
  REFUND_COMPLETED:   { bg: "#172554", color: "#93C5FD", border: "#1D4ED8" },
  RELEASED:           { bg: "#1B2726", color: "#9DB0AD", border: "#2B3C3A" },
  DEFAULT:            { bg: "#1B2726", color: "#9DB0AD", border: "#2B3C3A" },
};

/** Returns a MUI-compatible palette for the given color mode. */
export const getPalette = (mode) => {
  const isDark = mode === "dark";
  const ink = isDark ? "#EAF2F1" : "#0F1B1A";
  return {
    mode,
    common: { white: "#ffffff", black: "#0F1B1A" },
    primary: { main: BRAND.main, light: BRAND.light, dark: BRAND.dark, contrastText: "#ffffff" },
    secondary: { main: "#F59E0B", light: "#FBBF4D", dark: "#B45309", contrastText: "#1A1405" },
    success: { main: isDark ? "#34C48B" : "#0F7A4F" },
    warning: { main: isDark ? "#F2B24C" : "#B45309" },
    error: { main: isDark ? "#F0706F" : "#D03B3B" },
    info: { main: isDark ? "#5AA9F0" : "#1D6FD1" },
    background: {
      default: isDark ? "#0A1110" : "#F5F7F8",
      paper: isDark ? "#111A19" : "#FFFFFF",
    },
    text: {
      primary: ink,
      secondary: isDark ? "#9DB0AD" : "#53656A",
      disabled: isDark ? "#5F7471" : "#9AA9AD",
    },
    searchHighlight: isDark ? "#6b5b00" : "#FFF1A8",
    divider: isDark ? "#1F2D2B" : "#E3E9EB",
    action: {
      hover: alpha(isDark ? "#FFFFFF" : "#0F1B1A", isDark ? 0.06 : 0.04),
      selected: alpha(BRAND.main, isDark ? 0.2 : 0.1),
    },
    surface: {
      subtle: isDark ? "#162221" : "#F9FBFB",
      lane: isDark ? "#162221" : "#F3F6F7",
      nav: isDark ? "#0D1514" : "#FFFFFF",
      navDark: isDark ? "#0D1514" : "#FFFFFF",
      navHover: isDark ? "#182524" : "#F1F6F6",
      navBorder: isDark ? "#1F2D2B" : "#E3E9EB",
    },
    tint: {
      primary: alpha(BRAND.main, isDark ? 0.16 : 0.08),
      primaryStrong: alpha(BRAND.main, isDark ? 0.28 : 0.14),
      neutral: alpha(isDark ? "#FFFFFF" : "#0F1B1A", isDark ? 0.06 : 0.045),
    },
    gradients: {
      hero:
        "radial-gradient(900px 500px at 85% -10%, rgba(79,191,178,0.35), transparent 60%), " +
        "radial-gradient(600px 400px at -10% 110%, rgba(245,158,11,0.18), transparent 60%), " +
        "linear-gradient(160deg, #0B3D38 0%, #082B28 55%, #061D1B 100%)",
      brand: `linear-gradient(135deg, ${BRAND.main}, ${BRAND.light})`,
      catalog: "linear-gradient(135deg, #E2F5F2, #FFF1DB)",
      nav: isDark ? "linear-gradient(180deg,#0D1514,#0A1110)" : "linear-gradient(180deg,#FFFFFF,#F5F7F8)",
    },
    shadows: {
      card: isDark
        ? "0 1px 2px rgba(0,0,0,0.4), 0 4px 16px rgba(0,0,0,0.25)"
        : "0 1px 2px rgba(15,27,26,0.04), 0 4px 16px rgba(15,27,26,0.05)",
      raised: isDark
        ? "0 2px 4px rgba(0,0,0,0.4), 0 12px 28px rgba(0,0,0,0.35)"
        : "0 2px 4px rgba(15,27,26,0.05), 0 12px 28px rgba(15,27,26,0.09)",
      pop: isDark
        ? "0 16px 48px rgba(0,0,0,0.55)"
        : "0 16px 48px rgba(15,27,26,0.16)",
      focus: `0 0 0 3px ${alpha(BRAND.main, isDark ? 0.32 : 0.18)}`,
    },
    statusTones: isDark ? STATUS_TONES_DARK : STATUS_TONES_LIGHT,
    calendarChips: {
      teal: "#8ED3C9",
      green: "#A8DFB9",
      amber: "#FBE29A",
      orange: "#F9C896",
      blue: "#A5CCF5",
    },
  };
};

export default getPalette;
