/**
 * @file common.styles.js
 * @description Styled wrappers for shared UI primitives.
 */
import { styled } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Paper from "@mui/material/Paper";
import TableContainer from "@mui/material/TableContainer";
import Chip from "@mui/material/Chip";

export const PageStack = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(2.5),
}));

export const ToolbarRow = styled(Stack)(({ theme }) => ({
  flexDirection: "row",
  flexWrap: "wrap",
  gap: theme.spacing(1.5),
  alignItems: "center",
  justifyContent: "space-between",
}));

export const FilterRow = styled(Stack)(({ theme }) => ({
  flexDirection: "row",
  flexWrap: "wrap",
  gap: theme.spacing(1.5),
  alignItems: "center",
}));

export const FilterBar = styled(Stack)(({ theme }) => ({
  flexDirection: "row",
  flexWrap: "wrap",
  gap: theme.spacing(1.25),
  alignItems: "center",
  padding: theme.spacing(1.5),
  borderRadius: theme.shape.borderRadiusLg,
  border: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.background.paper,
  boxShadow: "none",
  "& > .MuiFormControl-root": {
    flex: "1 1 190px",
    minWidth: 180,
    width: "auto",
  },
  "& > .MuiBox-root": {
    flex: "1 1 240px",
    minWidth: 180,
    "& .MuiFormControl-root": { width: "100%" },
  },
  "& .MuiOutlinedInput-root": {
    borderRadius: theme.shape.borderRadiusMd,
    color: theme.palette.text.primary,
    backgroundColor: theme.palette.background.paper,
    transition: "box-shadow 160ms ease, background-color 160ms ease",
    "& fieldset": {
      borderColor: theme.palette.divider,
    },
    "&:hover fieldset": { borderColor: theme.palette.primary.light },
    "&.Mui-focused": { boxShadow: "none" },
    "&.Mui-focused fieldset": {
      borderColor: theme.palette.divider,
      borderWidth: 1,
    },
  },
  "& .MuiInputLabel-root, & .MuiSelect-icon": { color: theme.palette.text.secondary },
  "& .MuiInputLabel-root.Mui-focused": { color: theme.palette.primary.main },
  "& .MuiInputBase-input, & .MuiSelect-select": { color: theme.palette.text.primary },
  [theme.breakpoints.down("sm")]: {
    padding: theme.spacing(1.25),
    borderRadius: theme.shape.borderRadiusMd,
    "& > .MuiFormControl-root, & > .MuiBox-root": {
      flexBasis: "100%",
      minWidth: 0,
    },
  },
}));

export const GrowBox = styled(Box)({
  flex: 1,
  minWidth: 180,
});

export const TablePaper = styled(Paper)(({ theme }) => ({
  overflow: "hidden",
  borderRadius: theme.shape.borderRadiusLg,
  border: `1px solid ${theme.palette.divider}`,
  boxShadow: theme.palette.shadows.card,
  [theme.breakpoints.down("md")]: { display: "none" },
}));

export const DesktopTable = styled(TableContainer)({
  maxHeight: 640,
});

export const MobileCardList = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(1.5),
  [theme.breakpoints.up("md")]: { display: "none" },
}));

export const MobileCard = styled(Paper)(({ theme }) => ({
  position: "relative",
  padding: theme.spacing(2),
  borderRadius: theme.shape.borderRadiusLg,
  border: `1px solid ${theme.palette.divider}`,
  "& .MuiIconButton-root": {
    position: "absolute",
    top: 8,
    right: 8,
  },
  "& .MuiChip-root": {
    alignSelf: "flex-start",
  },
  "& .MuiTypography-root:first-of-type": {
    fontWeight: 600,
  },
}));

export const StatRoot = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2.5),
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(0.75),
  minHeight: 110,
  borderRadius: theme.shape.borderRadiusLg,
  border: `1px solid ${theme.palette.divider}`,
  boxShadow: theme.palette.shadows.card,
  backgroundColor: theme.palette.background.paper,
  transition: "transform 180ms ease, box-shadow 180ms ease",
  "&:hover": {
    transform: "translateY(-2px)",
    boxShadow: theme.palette.shadows.raised,
  },
}));

export const StatValue = styled(Box)(({ theme }) => ({
  fontFamily: theme.typography.h1.fontFamily,
  fontSize: "1.5rem",
  fontWeight: 700,
  letterSpacing: "-0.02em",
  color: theme.palette.text.primary,
}));

export const StatusToneChip = styled(Chip, {
  shouldForwardProp: (prop) => prop !== "tone",
})(({ tone, theme }) => {
  const map = theme.palette.statusTones || {};
  const colors = map[tone] || map.DEFAULT;
  return {
    backgroundColor: colors.bg,
    color: colors.color,
    border: `1px solid ${colors.border}`,
    fontWeight: 600,
    height: 26,
    fontSize: "0.75rem",
    borderRadius: theme.shape.borderRadiusPill,
    "& .MuiChip-label": {
      paddingLeft: 6,
      paddingRight: 8,
      textTransform: "capitalize",
      lineHeight: 1,
    },
    "&::before": {
      content: '""',
      width: 6,
      height: 6,
      borderRadius: "50%",
      backgroundColor: "currentColor",
      marginRight: 6,
      marginLeft: -2,
    },
  };
});

export const LoaderBox = styled(Stack)(({ theme }) => ({
  padding: theme.spacing(6),
  alignItems: "center",
  justifyContent: "center",
  gap: theme.spacing(2),
}));

export const EmptyBox = styled(Stack)(({ theme }) => ({
  padding: theme.spacing(6),
  alignItems: "center",
  gap: theme.spacing(1),
  color: theme.palette.text.secondary,
}));

export const HeaderRow = styled(Stack)(({ theme }) => ({
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: theme.spacing(2),
  flexWrap: "wrap",
}));

export const FormStack = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(2),
  paddingTop: theme.spacing(1),
}));

export const ErrorBanner = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: theme.spacing(2),
  borderRadius: theme.shape.borderRadiusMd,
  border: `1px solid ${theme.palette.error.main}`,
  backgroundColor: theme.palette.tint.neutral,
}));
