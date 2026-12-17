/**
 * @file ProductConfigDialog.jsx
 * @description Compact modal for product options scoped inside the booking drawer:
 *   - Contained inside the order drawer (position: absolute with backdrop)
 *   - Compact, modern split card layout with streamlined photo, options, live price & Add button
 */
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Divider from "@mui/material/Divider";
import Fade from "@mui/material/Fade";
import { alpha, useTheme } from "@mui/material/styles";
import Close from "@mui/icons-material/Close";
import AddShoppingCartOutlined from "@mui/icons-material/AddShoppingCartOutlined";
import { formatCurrency } from "../../utils/format.js";
import { Loader } from "../common/Loader.jsx";
import { getProductVisual, handleProductImageError } from "./orderTrackingConfig.js";

export const ProductConfigDialog = ({
  open,
  product,
  quote,
  quoteLoading,
  quantity,
  needsSiteVisit,
  showSiteVisitNotice = false,
  canAdd,
  onAdd,
  onClose,
  children,
}) => {
  const theme = useTheme();
  if (!open) return null;

  const name = product?.productName || product?.name || "";
  const visual = getProductVisual(name, theme, product?.imageUrl);
  const Icon = visual.Icon;

  return (
    <Fade in={open} timeout={180}>
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          zIndex: 1300,
          bgcolor: "rgba(15, 23, 42, 0.48)",
          backdropFilter: "blur(3px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: { xs: 1.5, sm: 2.5 },
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <Box
          sx={{
            width: "100%",
            maxWidth: 580,
            maxHeight: "90%",
            bgcolor: "background.paper",
            borderRadius: "16px",
            boxShadow: "0 20px 45px -10px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.08)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            animation: "popupScale 180ms cubic-bezier(0.16, 1, 0.3, 1)",
            "@keyframes popupScale": {
              from: { opacity: 0, transform: "scale(0.96)" },
              to: { opacity: 1, transform: "scale(1)" },
            },
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Bar */}
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{
              px: 2.25,
              py: 1.5,
              borderBottom: "1px solid",
              borderColor: "divider",
              bgcolor: (t) => alpha(t.palette.primary.main, 0.03),
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: "10px",
                  bgcolor: visual.bg,
                  overflow: "hidden",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                  border: "1px solid",
                  borderColor: "divider",
                }}
              >
                {visual.image ? (
                  <Box
                    component="img"
                    src={visual.image}
                    alt={name}
                    onError={(event) => handleProductImageError(event, visual.fallbackImage)}
                    sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <Icon sx={{ fontSize: 20, color: visual.accent }} />
                )}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" fontWeight={700} noWrap sx={{ lineHeight: 1.25 }}>
                  {name}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
                  Select product configuration
                </Typography>
              </Box>
            </Stack>

            <IconButton
              size="small"
              aria-label="Close"
              onClick={onClose}
              sx={{
                color: "text.secondary",
                "&:hover": { bgcolor: "action.hover", color: "text.primary" },
              }}
            >
              <Close fontSize="small" />
            </IconButton>
          </Stack>

          {/* Configurator Body */}
          <Box
            sx={{
              p: 2.25,
              overflowY: "auto",
              flex: 1,
              "&::-webkit-scrollbar": { width: "6px" },
              "&::-webkit-scrollbar-thumb": { bgcolor: "divider", borderRadius: "3px" },
            }}
          >
            {showSiteVisitNotice ? (
              <Alert severity="info" variant="outlined" sx={{ mb: 2, fontWeight: 600 }}>
                This item needs a site visit and will be booked separately.
              </Alert>
            ) : null}
            {children}
          </Box>

          {/* Bottom Action Footer */}
          <Divider />
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{
              px: 2.25,
              py: 1.5,
              bgcolor: "background.paper",
              gap: 2,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              {!needsSiteVisit && (
                <>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1 }}>
                    {quote
                      ? `Incl. GST ${formatCurrency((quote.cgstAmount || 0) + (quote.sgstAmount || 0))}`
                      : "Select all options"}
                  </Typography>
                  {quoteLoading ? (
                    <Loader fullScreen={false} minHeight={48} />
                  ) : (
                    <Typography
                      variant="h5"
                      fontWeight={800}
                      color="primary.main"
                      sx={{ fontVariantNumeric: "tabular-nums", mt: 0.25 }}
                    >
                      {quote ? formatCurrency(quote.totalAmount) : "₹0.00"}
                    </Typography>
                  )}
                </>
              )}
            </Box>

            <Button
              variant="contained"
              size="medium"
              startIcon={<AddShoppingCartOutlined />}
              onClick={onAdd}
              disabled={!canAdd}
              sx={{
                px: 2.75,
                py: 1,
                borderRadius: "10px",
                fontWeight: 700,
                boxShadow: "0 2px 8px rgba(14, 138, 126, 0.25)",
              }}
            >
              Add to cart{!needsSiteVisit && Number(quantity) > 1 ? ` · ${quantity}` : ""}
            </Button>
          </Stack>
        </Box>
      </Box>
    </Fade>
  );
};

export default ProductConfigDialog;
