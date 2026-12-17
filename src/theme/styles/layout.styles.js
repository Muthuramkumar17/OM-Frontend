/**
 * @file layout.styles.js
 * @description Sidebar, topbar, and shell layout.
 */
import { styled, alpha } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Drawer from "@mui/material/Drawer";
import ListItemButton from "@mui/material/ListItemButton";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";

export const Shell = styled(Box)({
  display: "flex",
  minHeight: "100vh",
});

export const NavDrawer = styled(Drawer)(({ theme }) => ({
  width: theme.shape.sidebarWidth,
  flexShrink: 0,
  "& .MuiDrawer-paper": {
    width: theme.shape.sidebarWidth,
    backgroundColor: theme.palette.surface.nav,
    color: theme.palette.text.primary,
    borderRight: `1px solid ${theme.palette.surface.navBorder}`,
    boxShadow: "none",
    borderRadius: 0,
    overflowX: "hidden",
    paddingBottom: theme.spacing(2),
  },
  [theme.breakpoints.down("md")]: {
    width: theme.shape.sidebarWidth,
    "& .MuiDrawer-paper": {
      width: theme.shape.sidebarWidth,
      boxShadow: theme.palette.shadows.pop,
    },
  },
}));

export const BrandRow = styled(Stack)(({ theme }) => ({
  flexDirection: "row",
  alignItems: "center",
  gap: theme.spacing(1.5),
  padding: theme.spacing(1.5, 2.5),
  minHeight: theme.shape.topbarHeight,
  borderBottom: `1px solid ${theme.palette.surface.navBorder}`,
  marginBottom: theme.spacing(0.5),
}));

export const BrandMark = styled(Box)(({ theme }) => ({
  width: 38,
  height: 38,
  borderRadius: theme.shape.borderRadiusMd,
  backgroundImage: theme.palette.gradients.brand,
  flexShrink: 0,
}));

export const SectionCaption = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2.5, 3, 0.75, 3),
  fontFamily: theme.typography.overline.fontFamily,
  fontSize: "0.6875rem",
  letterSpacing: "0.09em",
  textTransform: "uppercase",
  fontWeight: 700,
  color: theme.palette.text.disabled,
  textAlign: "left",
}));

export const NavButton = styled(ListItemButton, {
  shouldForwardProp: (prop) => prop !== "isActive",
})(({ theme, isActive }) => ({
  position: "relative",
  margin: theme.spacing(0.25, 1.5),
  borderRadius: theme.shape.borderRadiusMd,
  justifyContent: "flex-start",
  fontFamily: theme.typography.fontFamily,
  padding: theme.spacing(1, 1.5),
  minHeight: 42,
  color: isActive ? theme.palette.primary.main : theme.palette.text.secondary,
  backgroundColor: isActive ? theme.palette.tint.primary : "transparent",
  transition: "background-color 140ms ease, color 140ms ease",
  "&::before": {
    content: '""',
    position: "absolute",
    left: -12,
    top: 10,
    bottom: 10,
    width: 4,
    borderRadius: "0 4px 4px 0",
    backgroundColor: theme.palette.primary.main,
    opacity: isActive ? 1 : 0,
    transition: "opacity 140ms ease",
  },
  "&:hover": {
    backgroundColor: isActive ? theme.palette.tint.primaryStrong : theme.palette.surface.navHover,
    color: isActive ? theme.palette.primary.main : theme.palette.text.primary,
  },
  "& .MuiListItemIcon-root": {
    minWidth: 36,
    color: "inherit",
    justifyContent: "center",
    "& svg": { fontSize: 21 },
  },
  "& .MuiListItemText-root": { textAlign: "left", margin: 0 },
  "& .MuiListItemText-primary": { fontWeight: isActive ? 600 : 500 },
}));

export const Main = styled(Box)(({ theme }) => ({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
  backgroundColor: theme.palette.background.default,
}));

export const TopBar = styled(AppBar)(({ theme }) => ({
  position: "sticky",
  backgroundColor: alpha(theme.palette.background.paper, 0.82),
  backdropFilter: "saturate(180%) blur(14px)",
  color: theme.palette.text.primary,
  boxShadow: "none",
  borderBottom: `1px solid ${theme.palette.divider}`,
}));

export const TopToolbar = styled(Toolbar)(({ theme }) => ({
  minHeight: theme.shape.topbarHeight,
  gap: theme.spacing(1.5),
  justifyContent: "space-between",
}));

export const Content = styled(Box)(({ theme }) => ({
  maxWidth: 1440,
  width: "100%",
  margin: "0 auto",
  boxSizing: "border-box",
  padding: theme.spacing(4),
  [theme.breakpoints.down("lg")]: { padding: theme.spacing(3) },
  [theme.breakpoints.down("md")]: { padding: theme.spacing(2), paddingTop: theme.spacing(2.5) },
}));
