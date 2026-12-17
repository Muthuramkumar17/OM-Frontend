/**
 * @file StatCard.jsx
 * @description KPI metric card for dashboard stats.
 */
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Paper from "@mui/material/Paper";
import { alpha } from "@mui/material/styles";
import TrendingUpOutlined from "@mui/icons-material/TrendingUpOutlined";

/**
 * @param {object} props
 * @param {string} props.label - Metric label
 * @param {string|number} props.value - Metric value
 * @param {React.ElementType} props.icon - MUI icon component
 * @param {string} [props.trend] - Optional trend text e.g. "+12% today"
 * @param {"primary"|"success"|"warning"|"error"|"info"} [props.color] - Accent color key
 */
export const StatCard = ({ label, value, icon: Icon, trend, color = "primary" }) => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
        border: 1,
        borderColor: "divider",
        bgcolor: "background.paper",
        boxShadow: (t) => t.palette.shadows.card,
        display: "flex",
        flexDirection: "column",
        gap: 1.75,
        position: "relative",
        overflow: "hidden",
        transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
        "&::after": {
          content: '""',
          position: "absolute",
          inset: "0 auto 0 0",
          width: 3,
          bgcolor: `${color}.main`,
          opacity: 0.85,
        },
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: (t) => t.palette.shadows.raised,
          borderColor: (t) => alpha(t.palette[color]?.main || t.palette.primary.main, 0.35),
        },
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
        <Typography
          variant="caption"
          color="text.secondary"
          fontWeight={700}
          sx={{ letterSpacing: "0.07em", textTransform: "uppercase", fontSize: "0.6875rem" }}
        >
          {label}
        </Typography>
        {Icon && (
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: (t) => `${t.shape.borderRadiusMd}px`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              bgcolor: (t) => alpha(t.palette[color]?.main || t.palette.primary.main, 0.12),
              color: `${color}.main`,
            }}
          >
            <Icon sx={{ fontSize: 20 }} />
          </Box>
        )}
      </Stack>
      <Stack gap={0.5} sx={{ minWidth: 0 }}>
        <Typography
          variant="h2"
          sx={{ fontSize: "1.875rem", lineHeight: 1.1, letterSpacing: "-0.03em", fontWeight: 700 }}
        >
          {value ?? "—"}
        </Typography>
        {trend && (
          <Stack direction="row" alignItems="center" gap={0.5}>
            <TrendingUpOutlined sx={{ fontSize: 14, color: "success.main" }} />
            <Typography variant="caption" color="success.main" fontWeight={600}>
              {trend}
            </Typography>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
};

export default StatCard;
