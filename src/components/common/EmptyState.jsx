/**
 * @file EmptyState.jsx
 * @description Empty list placeholder with icon and optional action.
 */
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import InboxOutlined from "@mui/icons-material/InboxOutlined";
import { COMMON } from "../../constants/Content.js";

/** Renders an empty-state illustration with message and optional CTA. */
export const EmptyState = ({ message = COMMON.EMPTY, actionLabel, onAction, icon: Icon }) => {
  const IconComponent = Icon || InboxOutlined;
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        py: 6,
        px: 3,
        textAlign: "center",
      }}
    >
      <Box
        sx={{
          width: 64,
          height: 64,
          borderRadius: "20px",
          bgcolor: (t) => t.palette.tint.primary,
          border: 1,
          borderColor: (t) => t.palette.tint.primaryStrong,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <IconComponent sx={{ fontSize: 28, color: "primary.main" }} />
      </Box>
      <Box>
        <Typography variant="subtitle2" fontWeight={700} color="text.primary" gutterBottom>
          {message}
        </Typography>
        {actionLabel && onAction && (
          <Typography variant="body2" color="text.disabled">
            {actionLabel}
          </Typography>
        )}
      </Box>
      {onAction && actionLabel && (
        <Button variant="outlined" size="small" onClick={onAction} sx={{ mt: 0.5 }}>
          {actionLabel}
        </Button>
      )}
    </Box>
  );
};

export default EmptyState;
