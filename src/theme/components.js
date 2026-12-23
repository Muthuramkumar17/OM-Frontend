/**
 * @file components.js
 * @description Global MUI overrides bound to the active palette, shape, and typography.
 * All colors derive from palette tokens so light/dark stay consistent.
 */
import { alpha } from "@mui/material/styles";

/** Builds component overrides bound to the active palette and shape. */
export const getComponents = (palette, shape, typography) => {
  const isDark = palette.mode === "dark";
  const ease = `${shape.transitionMs} cubic-bezier(0.4, 0, 0.2, 1)`;

  return {
    MuiCssBaseline: {
      styleOverrides: {
        html: { WebkitFontSmoothing: "antialiased", MozOsxFontSmoothing: "grayscale" },
        body: {
          backgroundColor: palette.background.default,
          color: palette.text.primary,
          fontFamily: typography.fontFamily,
          margin: 0,
        },
        "::selection": { backgroundColor: palette.tint.primaryStrong },
        "*::-webkit-scrollbar": { width: 10, height: 10 },
        "*::-webkit-scrollbar-thumb": {
          backgroundColor: alpha(palette.text.secondary, 0.3),
          borderRadius: 8,
          border: `2px solid ${palette.background.default}`,
        },
        "*::-webkit-scrollbar-track": { backgroundColor: "transparent" },
      },
    },

    /* ─── Buttons ──────────────────────────────────────────────── */
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadiusMd,
          textTransform: "none",
          fontFamily: typography.button.fontFamily,
          fontWeight: 600,
          letterSpacing: "-0.005em",
          transition: `background-color ${ease}, box-shadow ${ease}, border-color ${ease}, transform ${ease}`,
          "&:focus-visible": { boxShadow: palette.shadows.focus },
          "&:active": { transform: "translateY(0.5px)" },
        },
        sizeSmall: { padding: "5px 12px", fontSize: "0.8125rem" },
        sizeMedium: { padding: "8px 18px" },
        sizeLarge: { padding: "11px 24px", fontSize: "0.9375rem" },
        containedPrimary: {
          backgroundImage: palette.gradients.brand,
          boxShadow: `0 1px 2px ${alpha(palette.primary.dark, 0.35)}, inset 0 1px 0 ${alpha("#fff", 0.18)}`,
          "&:hover": {
            backgroundImage: "none",
            backgroundColor: palette.primary.dark,
            boxShadow: `0 4px 12px ${alpha(palette.primary.main, 0.35)}`,
          },
          "&.Mui-disabled": { backgroundImage: "none" },
        },
        outlined: {
          borderColor: palette.divider,
          color: palette.text.primary,
          backgroundColor: palette.background.paper,
          "&:hover": {
            borderColor: palette.primary.main,
            backgroundColor: palette.tint.primary,
          },
        },
        outlinedPrimary: { borderColor: alpha(palette.primary.main, 0.45), color: isDark ? palette.primary.light : palette.primary.dark },
        text: {
          color: isDark ? palette.primary.light : palette.primary.dark,
          "&:hover": { backgroundColor: palette.tint.primary },
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: "16px 24px 20px",
          gap: 8,
          "& .MuiButton-text": {
            color: palette.text.secondary,
            "&:hover": { backgroundColor: palette.tint.neutral },
          },
        },
      },
    },

    /* ─── Paper / Card ─────────────────────────────────────────── */
    MuiPaper: {
      styleOverrides: {
        root: { borderRadius: shape.borderRadiusLg, backgroundImage: "none" },
        elevation1: { boxShadow: palette.shadows.card },
        elevation8: { boxShadow: palette.shadows.pop },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadiusLg,
          boxShadow: palette.shadows.card,
          border: `1px solid ${palette.divider}`,
        },
      },
    },

    /* ─── Inputs ───────────────────────────────────────────────── */
    MuiTextField: {
      defaultProps: {
        size: "small",
        fullWidth: true,
        onWheel: (event) => {
          if (event.target?.type === "number") event.target.blur();
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: { fontWeight: 500, "&.Mui-focused": { color: palette.primary.main } },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadiusMd,
          backgroundColor: palette.background.paper,
          transition: `box-shadow ${ease}`,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: isDark ? "#2A3B39" : "#D3DCDF" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: palette.primary.light },
          "&.Mui-focused": { boxShadow: "none" },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: isDark ? "#2A3B39" : "#D3DCDF",
            borderWidth: 1,
          },
          "&.Mui-error .MuiOutlinedInput-notchedOutline, &.Mui-error:hover .MuiOutlinedInput-notchedOutline":
            { borderColor: palette.error.main },
          "&.Mui-error.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: palette.error.main,
            borderWidth: 2,
          },
          "&.Mui-error.Mui-focused": { boxShadow: "none" },
          "& input[type='number']": {
            MozAppearance: "textfield",
            "&::-webkit-outer-spin-button, &::-webkit-inner-spin-button": {
              WebkitAppearance: "none",
              margin: 0,
            },
          },
        },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: { "&.Mui-error": { color: palette.error.main } },
      },
    },
    MuiCheckbox: { styleOverrides: { root: { borderRadius: shape.borderRadiusSm } } },
    MuiSwitch: {
      styleOverrides: { switchBase: { "&.Mui-checked + .MuiSwitch-track": { opacity: 0.9 } } },
    },

    /* ─── Chips ────────────────────────────────────────────────── */
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: shape.borderRadiusPill, fontWeight: 600, letterSpacing: "0.005em" },
        outlined: { borderColor: palette.divider },
        colorPrimary: { "&.MuiChip-filled": { backgroundColor: palette.tint.primaryStrong, color: isDark ? palette.primary.light : palette.primary.dark } },
      },
    },

    /* ─── Dialog / Drawer / Menu / Tooltip ─────────────────────── */
    MuiBackdrop: {
      styleOverrides: {
        root: { backgroundColor: alpha("#07100F", isDark ? 0.7 : 0.45), backdropFilter: "blur(3px)" },
        invisible: { backdropFilter: "none", backgroundColor: "transparent" },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: shape.borderRadiusXl,
          boxShadow: palette.shadows.pop,
          border: `1px solid ${palette.divider}`,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontFamily: typography.h4.fontFamily,
          fontWeight: 700,
          fontSize: "1.125rem",
          letterSpacing: "-0.01em",
          padding: "20px 24px 12px",
        },
      },
    },
    MuiDialogContent: { styleOverrides: { root: { padding: "8px 24px 16px" } } },
    MuiDrawer: {
      styleOverrides: {
        paper: { border: "none", boxShadow: palette.shadows.pop },
        paperAnchorRight: {
          "@media (min-width: 600px)": {
            borderTopLeftRadius: shape.borderRadiusXl,
            borderBottomLeftRadius: shape.borderRadiusXl,
          },
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          marginTop: 6,
          borderRadius: shape.borderRadiusMd,
          border: `1px solid ${palette.divider}`,
          boxShadow: palette.shadows.raised,
          minWidth: 200,
        },
        list: { padding: 6 },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadiusSm,
          fontSize: "0.875rem",
          minHeight: 38,
          "&.Mui-selected": { backgroundColor: palette.tint.primary },
          "&.Mui-selected:hover": { backgroundColor: palette.tint.primaryStrong },
        },
      },
    },
    MuiPopover: { styleOverrides: { paper: { boxShadow: palette.shadows.raised } } },
    MuiTooltip: {
      defaultProps: { arrow: true },
      styleOverrides: {
        tooltip: {
          backgroundColor: isDark ? "#2A3B39" : "#14201F",
          color: "#F2F7F6",
          fontSize: "0.75rem",
          fontWeight: 500,
          borderRadius: shape.borderRadiusSm,
          padding: "6px 10px",
        },
        arrow: { color: isDark ? "#2A3B39" : "#14201F" },
      },
    },

    /* ─── Tabs / Stepper / Progress ────────────────────────────── */
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 44 },
        indicator: { height: 3, borderRadius: `${shape.borderRadiusPill}px ${shape.borderRadiusPill}px 0 0` },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontFamily: typography.button.fontFamily,
          fontWeight: 600,
          fontSize: "0.875rem",
          minHeight: 44,
          color: palette.text.secondary,
          "&.Mui-selected": { color: palette.primary.main },
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
          borderColor: palette.divider,
          borderRadius: shape.borderRadiusMd,
          "&.Mui-selected": {
            color: isDark ? palette.primary.light : palette.primary.dark,
            backgroundColor: palette.tint.primaryStrong,
          },
        },
      },
    },
    MuiStepIcon: { styleOverrides: { root: { "&.Mui-completed, &.Mui-active": { color: palette.primary.main } } } },
    MuiStepLabel: { styleOverrides: { label: { fontWeight: 500, "&.Mui-active": { fontWeight: 700 } } } },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 6, borderRadius: shape.borderRadiusPill, backgroundColor: palette.tint.primaryStrong },
        bar: { borderRadius: shape.borderRadiusPill },
      },
    },

    /* ─── Tables ───────────────────────────────────────────────── */
    MuiTableHead: {
      styleOverrides: {
        root: { position: "sticky", top: 0, zIndex: 1, backgroundColor: palette.surface.lane },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottomColor: palette.divider, padding: "14px 16px" },
        head: {
          fontFamily: typography.button.fontFamily,
          fontWeight: 700,
          fontSize: "0.6875rem",
          textTransform: "uppercase",
          color: palette.text.secondary,
          letterSpacing: "0.07em",
          backgroundColor: palette.surface.lane,
          whiteSpace: "nowrap",
        },
        alignCenter: { textAlign: "left" },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: `background-color ${ease}`,
          "&:hover": { backgroundColor: palette.tint.primary },
          "&:last-child td": { borderBottom: "none" },
        },
      },
    },

    /* ─── Alerts ───────────────────────────────────────────────── */
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: shape.borderRadiusMd, border: "1px solid", alignItems: "center" },
        standardSuccess: { backgroundColor: alpha(palette.success.main, 0.09), borderColor: alpha(palette.success.main, 0.28) },
        standardError: { backgroundColor: alpha(palette.error.main, 0.09), borderColor: alpha(palette.error.main, 0.28) },
        standardWarning: { backgroundColor: alpha(palette.warning.main, 0.1), borderColor: alpha(palette.warning.main, 0.3) },
        standardInfo: { backgroundColor: alpha(palette.info.main, 0.09), borderColor: alpha(palette.info.main, 0.28) },
      },
    },

    /* ─── Misc ─────────────────────────────────────────────────── */
    MuiDivider: { styleOverrides: { root: { borderColor: palette.divider } } },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadiusMd,
          transition: `background-color ${ease}`,
          "&:focus-visible": { boxShadow: palette.shadows.focus },
        },
      },
    },
    MuiAvatar: { styleOverrides: { root: { fontWeight: 700, fontFamily: typography.button.fontFamily } } },
    MuiSkeleton: { defaultProps: { animation: "wave" }, styleOverrides: { root: { backgroundColor: palette.tint.neutral } } },
  };
};

export default getComponents;
