/**
 * @file CartPanel.jsx
 * @description Light, readable cart: thumbnails, quantity steppers, totals. Used as the sticky aside and inline on mobile.
 */
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import { useTheme } from "@mui/material/styles";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import { formatCurrency } from "../../utils/format.js";
import { getProductVisual, handleProductImageError } from "./orderTrackingConfig.js";
import QuantityStepper from "./QuantityStepper.jsx";

export const CartThumb = ({ name, imageUrl, size = 56 }) => {
  const theme = useTheme();
  const visual = getProductVisual(name, theme, imageUrl);
  const Icon = visual.Icon;
  return (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: `${theme.shape.borderRadiusMd}px`,
        overflow: "hidden",
        bgcolor: visual.bg,
        display: "grid",
        placeItems: "center",
        color: visual.accent,
      }}
    >
      {visual.image ? (
        <Box
          component="img"
          src={visual.image}
          alt=""
          onError={(event) => handleProductImageError(event, visual.fallbackImage)}
          sx={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <Icon />
      )}
    </Box>
  );
};

/** `onQtyChange(id, qty)` and `onRemove(id)` are optional; omit both for a read-only summary. */
export const CartPanel = ({
  items,
  totals,
  onQtyChange,
  onRemove,
  readOnly = false,
  removeAtRowEnd = false,
  hidePendingPrice = false,
  hideTotal = false,
  emptyHint = "Your cart is empty. Tap a product to add it.",
}) => {
  const hasPending = items.some((item) => item.pricePending);
  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Stack direction="row" alignItems="center" spacing={1}>
          <ShoppingBagOutlined sx={{ color: "primary.main" }} />
          <Typography variant="h4">Order cart</Typography>
        </Stack>
        <Typography
          variant="caption"
          fontWeight={700}
          sx={{
            px: 1.25,
            py: 0.4,
            borderRadius: "9999px",
            bgcolor: (t) => t.palette.tint.primaryStrong,
            color: "primary.main",
          }}
        >
          {items.length} item{items.length === 1 ? "" : "s"}
        </Typography>
      </Stack>

      {!items.length ? (
        <Box
          sx={{
            p: 3,
            textAlign: "center",
            borderRadius: (t) => `${t.shape.borderRadiusMd}px`,
            border: 1.5,
            borderStyle: "dashed",
            borderColor: "divider",
            color: "text.secondary",
          }}
        >
          <Typography variant="body2">{emptyHint}</Typography>
        </Box>
      ) : (
        <Stack spacing={1.25}>
          {items.map((item) => {
            const name = item.product.productName || item.product.name;
            const variantLabel =
              item.variant?.displayName && item.variant.displayName !== "Standard variant"
                ? item.variant.displayName
                : "";
            const showRemove = !readOnly && Boolean(onRemove);
            const removeButton = (
              <Tooltip title="Remove">
                <IconButton
                  size="small"
                  aria-label={`Remove ${name} from cart`}
                  onClick={() => onRemove(item.id)}
                  sx={{
                    color: "text.secondary",
                    "&:hover": { color: "error.main", bgcolor: "action.hover" },
                  }}
                >
                  <DeleteOutline fontSize="small" />
                </IconButton>
              </Tooltip>
            );
            return (
              <Box
                key={item.id}
                sx={{
                  containerType: "inline-size",
                  p: 1.5,
                  borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
                  border: 1,
                  borderColor: "divider",
                  bgcolor: "background.paper",
                  boxShadow: (t) => t.palette.shadows.card,
                }}
              >
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: showRemove && removeAtRowEnd
                      ? "auto minmax(0, 1fr) auto"
                      : "auto minmax(0, 1fr)",
                    gridTemplateAreas: showRemove && removeAtRowEnd
                      ? `"media copy remove" "meta meta meta"`
                      : `"media copy" "meta meta"`,
                    columnGap: 1.5,
                    rowGap: 1.25,
                    alignItems: "center",
                    "@container (min-width: 480px)": {
                      gridTemplateColumns: showRemove && removeAtRowEnd
                        ? "auto minmax(0, 1fr) auto auto"
                        : "auto minmax(0, 1fr) auto",
                      gridTemplateAreas: showRemove && removeAtRowEnd
                        ? `"media copy meta remove"`
                        : `"media copy meta"`,
                      columnGap: 2,
                    },
                  }}
                >
                  <Box sx={{ gridArea: "media" }}>
                    <CartThumb name={name} imageUrl={item.product.imageUrl} />
                  </Box>

                  <Box
                    sx={{
                      gridArea: "copy",
                      minWidth: 0,
                      pr: showRemove && !removeAtRowEnd ? 3.5 : 0,
                      position: "relative",
                    }}
                  >
                    <Typography fontWeight={700} sx={{ lineHeight: 1.3 }} noWrap>
                      {name}
                    </Typography>
                    {variantLabel ? (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mt: 0.25, lineHeight: 1.45 }}
                      >
                        {variantLabel}
                      </Typography>
                    ) : null}
                    {showRemove && !removeAtRowEnd ? (
                      <Box sx={{ position: "absolute", top: -4, right: -4 }}>{removeButton}</Box>
                    ) : null}
                  </Box>

                  {showRemove && removeAtRowEnd ? (
                    <Box sx={{ gridArea: "remove", display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
                      {removeButton}
                    </Box>
                  ) : null}

                  <Box
                    sx={{
                      gridArea: "meta",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1,
                      flexWrap: "wrap",
                      minWidth: 0,
                      "@container (min-width: 480px)": {
                        flexWrap: "nowrap",
                        justifyContent: "flex-end",
                      },
                    }}
                  >
                    {item.product?.requiresSiteVisit ? null : readOnly || !onQtyChange ? (
                      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
                        Qty {item.quantity}
                      </Typography>
                    ) : (
                      <QuantityStepper value={item.quantity} onChange={(qty) => onQtyChange(item.id, qty)} size={22} />
                    )}
                    {hidePendingPrice && item.pricePending ? null : (
                      <Stack
                        direction="row"
                        alignItems="baseline"
                        spacing={0.75}
                        sx={{ flexShrink: 0, ml: "auto", whiteSpace: "nowrap" }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          Amount
                        </Typography>
                        <Typography fontWeight={700} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {item.pricePending ? "Price pending" : formatCurrency(item.totalAmount)}
                        </Typography>
                      </Stack>
                    )}
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Stack>
      )}

      {items.length ? (
        <Box
          sx={{
            p: 1.75,
            borderRadius: (t) => `${t.shape.borderRadiusMd}px`,
            bgcolor: (t) => t.palette.tint.primary,
            border: 1,
            borderColor: (t) => t.palette.tint.primaryStrong,
          }}
        >
          {hasPending ? (
            <Typography variant="body2" color="text.secondary">
              Pricing will be set after the site visit.
            </Typography>
          ) : (
            <Stack spacing={0.75}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.875rem" }}>
                  Subtotal
                </Typography>
                <Typography variant="body2" fontWeight={600} sx={{ fontSize: "0.875rem", fontVariantNumeric: "tabular-nums" }}>
                  {formatCurrency(totals.subtotal)}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.875rem" }}>
                  GST
                </Typography>
                <Typography variant="body2" fontWeight={600} sx={{ fontSize: "0.875rem", fontVariantNumeric: "tabular-nums" }}>
                  {formatCurrency(totals.taxAmount)}
                </Typography>
              </Stack>
              {!hideTotal ? (
                <>
                  <Divider sx={{ my: 0.5 }} />
                  <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                    <Typography variant="body1" fontWeight={700} color="text.primary" sx={{ fontSize: "1rem" }}>
                      Total
                    </Typography>
                    <Typography variant="body1" fontWeight={700} color="primary.main" sx={{ fontSize: "1.125rem", fontVariantNumeric: "tabular-nums" }}>
                      {formatCurrency(totals.totalAmount)}
                    </Typography>
                  </Stack>
                </>
              ) : null}
            </Stack>
          )}
        </Box>
      ) : null}
    </Stack>
  );
};

export default CartPanel;
