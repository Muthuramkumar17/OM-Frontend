/**
 * @file StatusChip.jsx
 * @description Status badge using theme palette statusTones map.
 */
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { humanize } from "../../utils/format.js";

/** Maps status code to a visual pill using theme statusTones. */
export const StatusChip = ({ code, label, tone: toneName, size = "small" }) => {
  const tone = toneName || (code || "DEFAULT").toUpperCase();

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        px: size === "small" ? 1.25 : 1.75,
        py: size === "small" ? 0.35 : 0.6,
        borderRadius: "20px",
        border: "1px solid",
        borderColor: (t) => t.palette.statusTones?.[tone]?.border ?? t.palette.divider,
        bgcolor: (t) => t.palette.statusTones?.[tone]?.bg ?? "transparent",
      }}
    >
      <Typography
        component="span"
        sx={{
          fontSize: size === "small" ? "0.72rem" : "0.8125rem",
          fontWeight: 600,
          lineHeight: 1.4,
          letterSpacing: "0.02em",
          color: (t) => t.palette.statusTones?.[tone]?.color ?? t.palette.text.secondary,
          whiteSpace: "nowrap",
        }}
      >
        {humanize(label || code)}
      </Typography>
    </Box>
  );
};

export default StatusChip;
