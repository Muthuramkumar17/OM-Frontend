/**
 * @file PageHeader.jsx
 * @description Consistent page header with title, subtitle, and actions slot.
 */
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/** Page-level heading with optional subtitle and right-side actions. */
export const PageHeader = ({ title, subtitle, actions, badge }) => (
  <Stack
    direction={{ xs: "column", sm: "row" }}
    alignItems={{ xs: "flex-start", sm: "center" }}
    justifyContent="space-between"
    gap={2}
    sx={{ mb: 1 }}
  >
    <Stack direction="row" alignItems="center" gap={1.5}>
      <Stack gap={0.25}>
        <Stack direction="row" alignItems="center" gap={1}>
          <Typography variant="h2">
            {title}
          </Typography>
          {badge != null && (
            <Box
              sx={{
                display: "inline-flex",
                alignItems: "center",
                px: 1,
                py: 0.2,
                bgcolor: (t) => t.palette.tint.primaryStrong,
                color: "primary.main",
                borderRadius: "9999px",
                fontWeight: 700,
                fontSize: "0.75rem",
                letterSpacing: "0.02em",
              }}
            >
              {badge}
            </Box>
          )}
        </Stack>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Stack>
    </Stack>
    {actions && (
      <Stack direction="row" alignItems="center" gap={1} sx={{ flexShrink: 0 }}>
        {actions}
      </Stack>
    )}
  </Stack>
);

export default PageHeader;
