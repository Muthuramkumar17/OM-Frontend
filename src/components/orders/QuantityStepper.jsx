/**
 * @file QuantityStepper.jsx
 * @description Compact − / + quantity control with large touch targets.
 */
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Remove from "@mui/icons-material/Remove";
import Add from "@mui/icons-material/Add";

/** Stepper bounded by [min, max]. `size` is the button diameter in px. */
export const QuantityStepper = ({ value, onChange, min = 1, max = 10, size = 36, disabled = false }) => {
  const qty = Number(value) || min;
  const btn = {
    width: size,
    height: size,
    borderRadius: (t) => `${t.shape.borderRadiusSm}px`,
    color: "primary.main",
    "&:hover": { bgcolor: (t) => t.palette.tint.primaryStrong },
    "&.Mui-disabled": { color: "text.disabled" },
  };
  return (
    <Box
      role="group"
      aria-label="Quantity"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        border: 1,
        borderColor: "divider",
        borderRadius: (t) => `${t.shape.borderRadiusMd}px`,
        bgcolor: "background.paper",
        p: 0.25,
      }}
    >
      <IconButton aria-label="Decrease quantity" sx={btn} disabled={disabled || qty <= min} onClick={() => onChange(qty - 1)}>
        <Remove fontSize="small" />
      </IconButton>
      <Typography component="span" fontWeight={700} sx={{ minWidth: size, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>
        {qty}
      </Typography>
      <IconButton aria-label="Increase quantity" sx={btn} disabled={disabled || qty >= max} onClick={() => onChange(qty + 1)}>
        <Add fontSize="small" />
      </IconButton>
    </Box>
  );
};

export default QuantityStepper;
