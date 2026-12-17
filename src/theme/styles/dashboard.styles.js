/**
 * @file dashboard.styles.js
 * @description Dashboard hero, KPI, flow, and catalog layout.
 */
import { styled } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Paper from "@mui/material/Paper";
import Card from "@mui/material/Card";

const CATALOG_IMAGE_HEIGHT = 184;

export const DashboardHero = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3, 3.5),
  borderRadius: theme.shape.borderRadiusLg,
  color: "#ffffff",
  backgroundImage: theme.palette.gradients.hero,
  boxShadow: theme.palette.shadows.card,
  position: "relative",
  overflow: "hidden",
  "&::before": {
    content: '""',
    position: "absolute",
    top: -60,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(0, 150, 136, 0.25) 0%, transparent 70%)",
    pointerEvents: "none",
  },
  "& .MuiButton-contained": {
    backgroundColor: theme.palette.secondary.main,
    color: theme.palette.secondary.contrastText,
    "&:hover": {
      backgroundColor: theme.palette.secondary.dark,
    },
  },
  "& .MuiButton-outlined": {
    borderColor: "rgba(255, 255, 255, 0.7)",
    color: "#ffffff",
    "&:hover": {
      borderColor: "#ffffff",
      backgroundColor: "rgba(255, 255, 255, 0.1)",
    },
  },
  "& .MuiButton-text": {
    color: "#ffffff",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    "&:hover": {
      backgroundColor: "rgba(255, 255, 255, 0.2)",
    },
  },
}));

export const HeroContent = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(1),
  maxWidth: 620,
  position: "relative",
  zIndex: 1,
  "& .MuiTypography-h1": {
    color: "#ffffff",
    position: "relative",
    display: "inline-block",
    "&::after": {
      content: '""',
      display: "block",
      width: 48,
      height: 3,
      borderRadius: 2,
      backgroundColor: theme.palette.secondary.main,
      marginTop: theme.spacing(1),
    },
  },
}));

export const HeroEyebrow = styled(Stack)(({ theme }) => ({
  flexDirection: "row",
  alignItems: "center",
  gap: theme.spacing(1),
  color: theme.palette.primary.light,
  fontSize: "0.68rem",
  fontWeight: 700,
  letterSpacing: "0.16em",
  textTransform: "uppercase",
  "&::before": {
    content: '""',
    width: 7,
    height: 7,
    borderRadius: "50%",
    backgroundColor: theme.palette.secondary.main,
    boxShadow: "0 0 10px rgba(255, 152, 0, 0.6)",
  },
}));

export const KpiGrid = styled(Box)(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
  gap: theme.spacing(1.75),
}));

export const KpiCard = styled(Paper)(({ theme }) => ({
  minWidth: 0,
  padding: theme.spacing(2.25),
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(1.75),
  borderRadius: theme.shape.borderRadiusLg,
  border: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.background.paper,
  boxShadow: theme.palette.shadows.card,
  transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
  "&:hover": {
    transform: "translateY(-2px)",
    borderColor: theme.palette.primary.light,
    boxShadow: "0 10px 24px rgba(0, 0, 0, 0.08)",
  },
}));

export const KpiIcon = styled(Box)(({ theme }) => ({
  width: 46,
  height: 46,
  flex: "0 0 auto",
  display: "grid",
  placeItems: "center",
  borderRadius: theme.shape.borderRadiusMd,
  color: theme.palette.primary.dark,
  background: "rgba(0, 150, 136, 0.1)",
  "& svg": { fontSize: 22 },
}));

export const KpiCopy = styled(Stack)(({ theme }) => ({
  minWidth: 0,
  gap: theme.spacing(0.35),
  "& .MuiTypography-body2": {
    fontFamily: "inherit",
    fontWeight: 600,
  },
}));

export const KpiValue = styled(Box)(({ theme }) => ({
  color: theme.palette.text.primary,
  fontFamily: "inherit",
  fontSize: "1rem",
  fontWeight: 700,
  lineHeight: 1.15,
  letterSpacing: "-0.04em",
}));

export const SectionCard = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2.25),
  borderRadius: theme.shape.borderRadiusMd,
  border: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.background.paper,
  boxShadow: "none",
  "& .MuiTableHead-root": {
    "& .MuiTableCell-head": {
      paddingTop: theme.spacing(1.1),
      paddingBottom: theme.spacing(1.1),
      borderBottom: `1px solid ${theme.palette.divider}`,
      color: theme.palette.text.secondary,
      backgroundColor: theme.palette.surface.subtle,
      fontFamily: "inherit",
      fontSize: "1rem",
      fontWeight: 700,
      letterSpacing: "normal",
      textTransform: "none",
      whiteSpace: "nowrap",
    },
  },
  "& .MuiTableBody-root": {
    "& .MuiTableRow-root": {
      "&:last-of-type .MuiTableCell-body": {
        borderBottom: 0,
      },
    },
    "& .MuiTableCell-body": {
      fontFamily: "inherit",
      fontWeight: 700,
      paddingTop: theme.spacing(1.5),
      paddingBottom: theme.spacing(1.5),
      borderBottom: `1px solid ${theme.palette.divider}`,
    },
  },
  [theme.breakpoints.down("sm")]: {
    padding: theme.spacing(2),
  },
}));

export const SectionHeading = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(0.4),
  marginBottom: theme.spacing(2),
}));

export const SectionEyebrow = styled(Box)(({ theme }) => ({
  color: theme.palette.primary.main,
  fontSize: "0.66rem",
  fontWeight: 700,
  letterSpacing: "0.14em",
  textTransform: "uppercase",
}));

export const CatalogGrid = styled(Box)(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(205px, 1fr))",
  gap: theme.spacing(1.75),
}));

export const CatalogCard = styled(Card)(({ theme }) => ({
  minWidth: 0,
  padding: theme.spacing(1.25),
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(0.8),
  borderRadius: theme.shape.borderRadiusLg,
  border: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.background.paper,
  boxShadow: theme.palette.shadows.card,
  transition: "transform 180ms ease, box-shadow 180ms ease",
  "&:hover": {
    transform: "translateY(-3px)",
    boxShadow: "0 10px 24px rgba(0, 0, 0, 0.08)",
  },
}));

export const CatalogArt = styled(Box)(({ theme }) => ({
  height: CATALOG_IMAGE_HEIGHT,
  borderRadius: theme.shape.borderRadiusMd,
  overflow: "hidden",
  backgroundColor: theme.palette.surface.lane,
  "& img": {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    transition: "transform 300ms ease",
  },
  ".MuiCard-root:hover & img": { transform: "scale(1.035)" },
}));
