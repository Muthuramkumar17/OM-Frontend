import { useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import QuantityStepper from "./QuantityStepper.jsx";
import { Loader } from "../common/Loader.jsx";
import { getProductAttributes, listProductVariants } from "../../services/api.js";
import { idOf } from "../../utils/format.js";

const ProductConfigurator = ({ products, productId, variantId, bookingType, quantity, onQuantityChange, onChange, onValidityChange, display = "select" }) => {
  const [attributes, setAttributes] = useState([]);
  const [variants, setVariants] = useState([]);
  const [selectedValues, setSelectedValues] = useState({});
  const [optionsLoadedForProduct, setOptionsLoadedForProduct] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const product = products.find((item) => idOf(item) === productId);

  useEffect(() => {
    let active = true;
    setSelectedValues({});
    setAttributes([]);
    setVariants([]);
    setOptionsLoadedForProduct("");
    onChange({ productId, variantId: "" });
    if (!productId) return undefined;
    onValidityChange(false);
    setLoading(true);
    setLoadError("");
    Promise.all([getProductAttributes(productId), listProductVariants(productId)])
      .then(([attributeResult, variantResult]) => {
        if (!active) return;
        const nextAttributes = attributeResult.data || [];
        const nextVariants = variantResult.data || [];
        setAttributes(nextAttributes);
        setVariants(nextVariants);
        setOptionsLoadedForProduct(productId);
        if (!nextAttributes.length) {
          const standard = nextVariants.find((item) => !item.variantCombination?.length);
          if (standard) {
            onChange({
              productId,
              variantId: idOf(standard),
              variant: standard,
              variantLabel: standard.variantName || "Standard variant",
            });
          }
        }
      })
      .catch((error) => {
        if (active) setLoadError(error.message || "Unable to load product options.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  const selectedVariant = useMemo(() => {
    if (!attributes.length) return variants.find((variant) => idOf(variant) === variantId) || null;
    if (attributes.some((attribute) => !selectedValues[idOf(attribute)])) return null;
    return variants.find((variant) =>
      (variant.variantCombination || []).length === attributes.length &&
      (variant.variantCombination || []).every((entry) => selectedValues[idOf(entry.attributeId)] === idOf(entry.valueId))
    ) || null;
  }, [attributes, selectedValues, variants, variantId]);

  const selectedVariantLabel = useMemo(() => {
    if (!selectedVariant) return "";
    const optionLabels = (selectedVariant.variantCombination || []).map((entry) => {
      const attribute = attributes.find((item) => idOf(item) === idOf(entry.attributeId));
      const value = attribute?.values?.find((item) => idOf(item) === idOf(entry.valueId));
      if (!value?.value) return "";
      return attribute?.attributeName
        ? `${attribute.attributeName} - ${value.value}`
        : value.value;
    }).filter(Boolean);
    return optionLabels.join(" · ") || selectedVariant.variantName || "Standard variant";
  }, [attributes, selectedVariant]);

  const optionsLoaded = optionsLoadedForProduct === productId;
  const hasNoOptions = optionsLoaded && !attributes.length && !variants.length;
  const configurationReady =
    optionsLoaded && !loading && !loadError && (hasNoOptions || Boolean(selectedVariant));
  const noOptionMessage = product?.requiresSiteVisit
    ? "No attributes configured."
    : "This product has no active option or price configured yet.";
  const noOptionsAlertSx = product?.requiresSiteVisit
    ? {
        justifyContent: "center",
        textAlign: "center",
        "& .MuiAlert-message": { width: "100%", textAlign: "center" },
      }
    : undefined;

  useEffect(() => {
    if (selectedVariant && idOf(selectedVariant) !== variantId) {
      onChange({
        productId,
        variantId: idOf(selectedVariant),
        variant: selectedVariant,
        variantLabel: selectedVariantLabel,
      });
    } else if (!selectedVariant && variantId) {
      onChange({ productId, variantId: "" });
    }
  }, [productId, selectedVariant, selectedVariantLabel, variantId]);

  useEffect(() => {
    onValidityChange(configurationReady);
  }, [configurationReady]);

  const handleAttributeChange = (attributeId, valueId) => {
    setSelectedValues((current) => ({ ...current, [attributeId]: valueId }));
  };

  const standardFieldSx = {
    "& .MuiInputLabel-root": {
      fontSize: "16px",
      fontWeight: 600,
      color: "#53656A",
      "&.Mui-focused": { color: "#0E8A7E" },
    },
    "& .MuiInput-underline:after": {
      borderBottomColor: "#0E8A7E",
    },
    "& .MuiInput-underline:hover:not(.Mui-disabled):before": {
      borderBottomColor: "#0E8A7E",
    },
  };

  if (display === "chips") {
    return (
      <Stack spacing={2.5} sx={{ width: "100%" }}>
        {!products.length ? <Alert severity="info">No active {bookingType === "RETAIL" ? "products" : "services"} are available for booking.</Alert> : null}
        {attributes.map((attribute) => (
          <Box key={idOf(attribute)}>
            <Typography variant="overline" color="text.secondary" sx={{ display: "block", mb: 1 }}>
              {attribute.attributeName}
              {selectedValues[idOf(attribute)] ? null : <Box component="span" sx={{ color: "error.main", ml: 0.5 }}>*</Box>}
            </Typography>
            <Box role="radiogroup" aria-label={attribute.attributeName} sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {(attribute.values || []).map((value) => {
                const selected = selectedValues[idOf(attribute)] === idOf(value);
                return (
                  <Box
                    key={idOf(value)}
                    component="button"
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleAttributeChange(idOf(attribute), idOf(value))}
                    sx={(t) => ({
                      minHeight: 44,
                      minWidth: 64,
                      px: 2,
                      cursor: "pointer",
                      font: "inherit",
                      fontWeight: selected ? 700 : 500,
                      borderRadius: `${t.shape.borderRadiusMd}px`,
                      border: 1.5,
                      borderStyle: "solid",
                      borderColor: selected ? "primary.main" : "divider",
                      bgcolor: selected ? t.palette.tint.primaryStrong : "background.paper",
                      color: selected ? "primary.main" : "text.primary",
                      transition: "all 120ms ease",
                      "&:hover": { borderColor: "primary.main" },
                      "&:focus-visible": { outline: "none", boxShadow: t.palette.shadows.focus },
                    })}
                  >
                    {value.value}
                  </Box>
                );
              })}
            </Box>
          </Box>
        ))}
        {bookingType === "RETAIL" && productId && !product?.requiresSiteVisit && onQuantityChange ? (
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="overline" color="text.secondary">Quantity</Typography>
            <QuantityStepper value={quantity} onChange={onQuantityChange} size={40} />
          </Stack>
        ) : null}
        {loading ? <Loader fullScreen={false} /> : null}
        {loadError ? <Alert severity="error">{loadError}</Alert> : null}
        {!loading && !loadError && product && hasNoOptions ? (
          <Alert
            severity={product.requiresSiteVisit ? "info" : "warning"}
            icon={product.requiresSiteVisit ? false : undefined}
            sx={noOptionsAlertSx}
          >
            {noOptionMessage}
          </Alert>
        ) : null}
        {product && attributes.length && Object.keys(selectedValues).length === attributes.length && !selectedVariant ? <Alert severity="warning">The selected combination is not available.</Alert> : null}
      </Stack>
    );
  }

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, columnGap: 4, rowGap: 3.5, width: "100%" }}>
      {!products.length ? <Alert severity="info" sx={{ gridColumn: "1 / -1" }}>No active {bookingType === "RETAIL" ? "products" : "services"} are available for booking.</Alert> : null}
      {attributes.map((attribute) => (
        <TextField key={idOf(attribute)} variant="standard" select fullWidth label={attribute.attributeName} value={selectedValues[idOf(attribute)] || ""} onChange={(event) => handleAttributeChange(idOf(attribute), event.target.value)} sx={standardFieldSx}>
          {(attribute.values || []).map((value) => <MenuItem key={idOf(value)} value={idOf(value)}>{value.value}</MenuItem>)}
        </TextField>
      ))}
      {bookingType === "RETAIL" && productId && !product?.requiresSiteVisit && onQuantityChange ? (
        <TextField variant="standard" select fullWidth label="Quantity" value={quantity ?? ""} onChange={(event) => onQuantityChange(event.target.value)} sx={standardFieldSx}>
          <MenuItem value="">Select quantity</MenuItem>
          {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)}
        </TextField>
      ) : null}
      {loading ? (
        <Box sx={{ gridColumn: "1 / -1" }}>
          <Loader fullScreen={false} />
        </Box>
      ) : null}
      {loadError ? <Alert severity="error" sx={{ gridColumn: "1 / -1" }}>{loadError}</Alert> : null}
      {!loading && !loadError && product && hasNoOptions ? (
      <Alert
        severity={product.requiresSiteVisit ? "info" : "warning"}
        icon={product.requiresSiteVisit ? false : undefined}
        sx={{ gridColumn: "1 / -1", ...noOptionsAlertSx }}
      >
          {noOptionMessage}
        </Alert>
      ) : null}
      {product && attributes.length && Object.keys(selectedValues).length === attributes.length && !selectedVariant ? <Alert severity="warning" sx={{ gridColumn: "1 / -1" }}>The selected combination is not available.</Alert> : null}
    </Box>
  );
};

export default ProductConfigurator;
