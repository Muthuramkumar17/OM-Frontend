/**
 * @file BookingShell.jsx
 * @description Order-booking workspace: stepper header, scrollable body, optional sticky cart aside, sticky action bar.
 */
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import CircularProgress from "@mui/material/CircularProgress";
import Tooltip from "@mui/material/Tooltip";
import Close from "@mui/icons-material/Close";
import Check from "@mui/icons-material/Check";
import ArrowBack from "@mui/icons-material/ArrowBack";
import ArrowForward from "@mui/icons-material/ArrowForward";
import { formatCurrency } from "../../utils/format.js";

const StepDot = ({ index, active, completed, disabled, icon: StepIcon }) => (
  <Box
    sx={{
      width: 28, height: 28, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: "0.75rem", fontWeight: 700,
      bgcolor: disabled ? "action.disabledBackground" : completed || active ? "primary.main" : "transparent",
      color: disabled ? "text.disabled" : completed || active ? "primary.contrastText" : "text.secondary",
      border: 1.5, borderColor: disabled ? "action.disabled" : completed || active ? "primary.main" : "divider",
      boxShadow: active && !disabled ? (t) => t.palette.shadows.focus : "none",
      transition: "all 160ms ease",
    }}
  >
    {completed ? <Check sx={{ fontSize: 15 }} /> : StepIcon ? <StepIcon sx={{ fontSize: 15 }} /> : index + 1}
  </Box>
);

export const BookingShell = ({
  steps, activeStep, onStepClick, disabledSteps = [], onClose, title, subtitle, children, aside, total,
  onBack, backLabel, backDisabled, onNext, nextLabel, nextDisabled, nextLoading, nextIcon, isFinal,
  overlay, onChangeCapture,
}) => {
  return (
    <Drawer
      anchor="right"
      open
      onClose={onClose}
      onChangeCapture={onChangeCapture}
      PaperProps={{
        sx: {
          /* ── Single consistent drawer width for every step ── */
          width: { xs: "100vw", sm: "min(960px, 96vw)" },
          maxWidth: "100vw",
          height: "100dvh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          borderRadius: 0,
          borderTopLeftRadius: "0 !important",
          borderBottomLeftRadius: "0 !important",
          bgcolor: "background.default",
        },
      }}
      slotProps={{
        paper: {
          sx: {
            /* ── Single consistent drawer width for every step ── */
            width: { xs: "100vw", sm: "min(960px, 96vw)" },
            maxWidth: "100vw",
            height: "100dvh",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            borderRadius: 0,
            borderTopLeftRadius: "0 !important",
            borderBottomLeftRadius: "0 !important",
            bgcolor: "background.default",
          },
        },
      }}
    >
      <Box
        sx={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
      {/* Header */}
      <Box
        component="header"
        sx={{
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
          px: { xs: 2, sm: 3 },
          py: 2,
          flexShrink: 0,
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" fontWeight={700} color="text.primary" noWrap sx={{ lineHeight: 1.3 }}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap sx={{ mt: 0.25 }}>
              {subtitle}
            </Typography>
          </Box>
          <IconButton
            aria-label="Close order booking"
            onClick={onClose}
            size="small"
            sx={{
              color: "text.secondary",
              border: 1,
              borderColor: "divider",
              borderRadius: 1.5,
              "&:hover": { bgcolor: "action.hover", color: "text.primary" },
            }}
          >
            <Close fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      {/* Body */}
      <Box sx={{ flex: 1, minHeight: 0, display: "flex" }}>
        <Box sx={{ flex: 1, minWidth: 0, overflowY: "auto", px: { xs: 2, sm: 2.5 }, py: 2 }}>
          <Box sx={{ maxWidth: "100%", mx: 0 }}>
            {/* Elegant 3-step progress indicator */}
            <Box
              component="nav"
              aria-label="Order booking progress"
              sx={{
                mb: 2,
                p: 0.75,
                bgcolor: "background.paper",
                border: 1,
                borderColor: "divider",
                borderRadius: 2,
              }}
            >
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${steps.length}, 1fr)`,
                  gap: 1,
                }}
              >
                {steps.map(({ label, icon }, index) => {
                  const completed = index < activeStep;
                  const active = index === activeStep;
                  const disabled = disabledSteps.includes(index);
                  const clickable =
                    completed &&
                    Boolean(onStepClick) &&
                    !disabled;
                  return (
                    <Box
                      key={label}
                      component={clickable ? "button" : "div"}
                      type={clickable ? "button" : undefined}
                      onClick={clickable ? () => onStepClick(index) : undefined}
                      aria-current={active ? "step" : undefined}
                      aria-disabled={disabled || undefined}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        px: 1.25,
                        py: 0.875,
                        borderRadius: 1.5,
                        border: 1,
                        borderColor: disabled
                          ? "divider"
                          : active
                            ? "primary.main"
                            : completed
                              ? "divider"
                              : "transparent",
                        bgcolor: disabled
                          ? "action.disabledBackground"
                          : active
                            ? (t) => `${t.palette.primary.main}0D`
                            : "transparent",
                        opacity: disabled ? 0.55 : 1,
                        cursor: clickable ? "pointer" : "default",
                        textAlign: "left",
                        transition: "all 160ms ease",
                        "&:hover": clickable
                          ? { bgcolor: "action.hover" }
                          : undefined,
                      }}
                    >
                      <StepDot index={index} active={active} completed={completed} disabled={disabled} icon={icon} />
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            display: "block",
                            fontSize: "11px",
                            fontWeight: 600,
                            lineHeight: 1.2,
                            color: disabled
                              ? "text.disabled"
                              : active
                                ? "primary.main"
                                : completed
                                  ? "text.secondary"
                                  : "text.disabled",
                          }}
                        >
                          Step {index + 1}
                        </Typography>
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{
                            fontSize: "13px",
                            fontWeight: active ? 700 : 500,
                            lineHeight: 1.3,
                            color: disabled
                              ? "text.disabled"
                              : active || completed
                                ? "text.primary"
                                : "text.secondary",
                            display: { xs: active ? "block" : "none", sm: "block" },
                          }}
                        >
                          {label}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            {children}
          </Box>
        </Box>
        {aside ? (
          <Box
            component="aside"
            sx={{
              display: { xs: "none", md: "block" },
              width: 280,
              flexShrink: 0,
              overflowY: "auto",
              px: 2.5,
              py: 2.5,
              bgcolor: "background.paper",
              borderLeft: 1,
              borderColor: "divider",
            }}
          >
            {aside}
          </Box>
        ) : null}
      </Box>

      {/* Action bar */}
      <Box
        sx={{
          flexShrink: 0,
          bgcolor: "transparent",
          borderTop: 1,
          borderColor: "divider",
          px: { xs: 2, sm: 3 },
          py: 1.75,
          pb: "max(14px, env(safe-area-inset-bottom))",
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2}>
          <Button
            variant="text"
            color="inherit"
            startIcon={<ArrowBack />}
            onClick={onBack}
            disabled={backDisabled || nextLoading}
            sx={{
              minHeight: 40,
              borderRadius: "10px",
              px: 2,
              fontWeight: 600,
              color: "text.secondary",
              "&:hover": { bgcolor: "action.hover", color: "text.primary" },
            }}
          >
            {backLabel}
          </Button>

          <Button
            variant="contained"
            disableRipple
            onClick={onNext}
            disabled={nextDisabled || nextLoading}
            endIcon={
              nextLoading ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                nextIcon || (isFinal ? null : <ArrowForward />)
              )
            }
            sx={{
              minHeight: 42,
              borderRadius: "10px",
              px: 3,
              fontWeight: 700,
              boxShadow: "0 2px 8px rgba(14, 138, 126, 0.25)",
              "&:hover": {
                boxShadow: "0 4px 14px rgba(14, 138, 126, 0.35)",
              },
              "&.Mui-focusVisible": {
                outline: "2px solid",
                outlineColor: "primary.dark",
                outlineOffset: 2,
              },
            }}
          >
            {nextLabel}
          </Button>
        </Stack>
      </Box>

      {overlay}
      </Box>
    </Drawer>
  );
};

export default BookingShell;
