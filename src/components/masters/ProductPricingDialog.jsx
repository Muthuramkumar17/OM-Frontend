import { useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { getCatalogOptions, listMaster, listProductPricing } from "../../services/api.js";
import { idOf } from "../../utils/format.js";
import { Loader } from "../common/Loader.jsx";

const sameVariantCombination = (variant, attributes, selectedValues) => {
  const combination = variant.variantCombination || [];
  if (combination.length !== attributes.length) return false;

  return attributes.every((attribute) =>
    combination.some((item) =>
      String(idOf(item.attributeId)) === String(idOf(attribute)) &&
      String(idOf(item.valueId)) === String(selectedValues[idOf(attribute)])
    )
  );
};

const getUnambiguousAttributeValues = ({ attributes = [], variants = [] }) => {
  if (!variants.length) return {};

  return attributes.reduce((selectedValues, attribute) => {
    const entries = variants.map((variant) =>
      (variant.variantCombination || []).find(
        (item) => String(idOf(item.attributeId)) === String(idOf(attribute))
      )
    );
    if (entries.some((entry) => !entry?.valueId)) return selectedValues;

    const valueIds = entries.map((entry) => String(idOf(entry.valueId)));
    if (new Set(valueIds).size === 1) {
      selectedValues[idOf(attribute)] = idOf(entries[0].valueId);
    }
    return selectedValues;
  }, {});
};

const apiErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const ProductPricingDialog = ({
  open,
  title,
  initialValues,
  onClose,
  onSubmit,
}) => {
  const [products, setProducts] = useState([]);
  const [optionsByProduct, setOptionsByProduct] = useState({});
  const [taxes, setTaxes] = useState([]);
  const [existingPricings, setExistingPricings] = useState([]);
  const [productId, setProductId] = useState("");
  const [selectedValues, setSelectedValues] = useState({});
  const [taxId, setTaxId] = useState("");
  const [price, setPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [formDirty, setFormDirty] = useState(false);

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    setLoading(true);
    setError("");
    setFieldErrors({});
    setFormDirty(false);
    setDiscardConfirmOpen(false);

    const loadOptions = async () => {
      try {
        const [catalogResult, taxResult, pricingResult] = await Promise.all([
          getCatalogOptions(),
          listMaster("taxes", { limit: 100 }),
          listProductPricing({ limit: 1000 }),
        ]);
        if (cancelled) return;

        const catalog = catalogResult.data || {};
        const currentVariant = initialValues?.productVariantId;
        const currentProductId = idOf(currentVariant?.productId);
        const values = {};
        (currentVariant?.variantCombination || []).forEach((item) => {
          values[idOf(item.attributeId)] = idOf(item.valueId);
        });

        setProducts(catalog.products || []);
        setOptionsByProduct(catalog.optionsByProduct || {});
        setTaxes(taxResult.data || []);
        setExistingPricings(pricingResult.data || []);
        setProductId(currentProductId);
        setSelectedValues(values);
        setTaxId(idOf(initialValues?.taxId));
        setPrice(initialValues?.price ?? "");
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError.message || "Unable to load product pricing options.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadOptions();
    return () => {
      cancelled = true;
    };
  }, [open, initialValues]);

  const productOptions = optionsByProduct[productId] || {
    attributes: [],
    variants: [],
  };
  const attributes = productOptions.attributes || [];
  const selectedVariant = useMemo(
    () => productOptions.variants.find((variant) =>
      sameVariantCombination(variant, attributes, selectedValues)
    ),
    [productOptions.variants, attributes, selectedValues]
  );
  const currentPricingId = idOf(initialValues);
  const hasOtherPricing = selectedVariant && existingPricings.some(
    (pricing) =>
      pricing.isActive !== false &&
      String(idOf(pricing.productVariantId)) === String(idOf(selectedVariant)) &&
      String(idOf(pricing)) !== String(currentPricingId)
  );
  const handleProductChange = (nextProductId) => {
    setFormDirty(true);
    setProductId(nextProductId);
    setSelectedValues(getUnambiguousAttributeValues(
      optionsByProduct[nextProductId] || { attributes: [], variants: [] }
    ));
    setError("");
    setFieldErrors({});
  };

  const requestClose = () => {
    if (saving) return;
    if (formDirty) setDiscardConfirmOpen(true);
    else onClose();
  };

  const discardChanges = () => {
    setDiscardConfirmOpen(false);
    setFormDirty(false);
    onClose();
  };

  const handleSave = async () => {
    const nextFieldErrors = {};
    if (!productId) nextFieldErrors.productId = "Product is required.";
    attributes.forEach((attribute) => {
      if (!selectedValues[idOf(attribute)]) {
        nextFieldErrors[idOf(attribute)] = `${attribute.attributeName} is required.`;
      }
    });
    if (price === "" || price === null || !String(price).trim()) {
      nextFieldErrors.price = "Price is required.";
    } else if (!Number.isFinite(Number(price)) || Number(price) < 0) {
      nextFieldErrors.price = "Enter a valid price of 0 or more.";
    }

    const hasAllAttributes = attributes.every(
      (attribute) => Boolean(selectedValues[idOf(attribute)])
    );
    if (productId && hasAllAttributes && !selectedVariant) {
      const fieldName = attributes.length
        ? idOf(attributes[attributes.length - 1])
        : "productId";
      nextFieldErrors[fieldName] =
        "No matching variant exists for this selection.";
    }
    if (hasOtherPricing) {
      const fieldName = attributes.length
        ? idOf(attributes[attributes.length - 1])
        : "productId";
      nextFieldErrors[fieldName] =
        "This variant already has a pricing record.";
    }
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length || !selectedVariant || hasOtherPricing) return;

    setSaving(true);
    setError("");
    try {
      await onSubmit({
        productVariantId: idOf(selectedVariant),
        taxId: taxId || null,
        price: Number(price),
      });
    } catch (requestError) {
      setError(apiErrorMessage(requestError, "Unable to save product pricing."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <Dialog open={open} onClose={requestClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          {loading ? (
            <Loader fullScreen={false} />
          ) : (
            <>
              <TextField
                select
                required
                label="Product"
                value={productId}
                onChange={(event) => handleProductChange(event.target.value)}
                error={Boolean(fieldErrors.productId)}
                helperText={fieldErrors.productId}
                disabled={loading || saving}
              >
                <MenuItem value="">Choose a product</MenuItem>
                {products.map((product) => (
                  <MenuItem key={idOf(product)} value={idOf(product)}>
                    {product.productName}
                  </MenuItem>
                ))}
              </TextField>

              {attributes.map((attribute) => (
                <TextField
                  key={idOf(attribute)}
                  select
                  required
                  label={attribute.attributeName}
                  value={selectedValues[idOf(attribute)] || ""}
                  onChange={(event) => {
                    setFormDirty(true);
                    setFieldErrors((current) => {
                      const next = { ...current };
                      attributes.forEach((item) => delete next[idOf(item)]);
                      delete next.productId;
                      return next;
                    });
                    setSelectedValues((current) => ({
                      ...current,
                      [idOf(attribute)]: event.target.value,
                    }));
                  }}
                  error={Boolean(fieldErrors[idOf(attribute)])}
                  helperText={fieldErrors[idOf(attribute)]}
                  disabled={loading || saving}
                >
                  <MenuItem value="">Choose {attribute.attributeName}</MenuItem>
                  {(attribute.values || []).map((value) => (
                    <MenuItem key={idOf(value)} value={idOf(value)}>
                      {value.value}
                    </MenuItem>
                  ))}
                </TextField>
              ))}

              {productId && attributes.length === 0 && !productOptions.variants.length ? (
                <Alert severity="info">
                  No variants are configured for this product. Configure a variant before adding pricing.
                </Alert>
              ) : null}
              {productId && attributes.length > 0 && Object.keys(selectedValues).length === attributes.length && !selectedVariant ? (
                <Alert severity="warning">
                  No matching variant exists for this selection. Configure the variant before adding pricing.
                </Alert>
              ) : null}
              {hasOtherPricing ? (
                <Alert severity="warning">
                  This variant already has a pricing record. Choose another variant.
                </Alert>
              ) : null}

              <TextField
                select
                label="Tax"
                value={taxId}
                onChange={(event) => { setFormDirty(true); setTaxId(event.target.value); }}
                disabled={loading || saving}
              >
                <MenuItem value="">No tax</MenuItem>
                {taxes.map((tax) => (
                  <MenuItem key={idOf(tax)} value={idOf(tax)}>
                    {`${tax.state || ""}${tax.city ? `, ${tax.city}` : ""} · CGST ${Number(tax.cgstRate || 0)}% + SGST ${Number(tax.sgstRate || 0)}%`}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                required
                type="number"
                label="Price"
                value={price}
                onChange={(event) => {
                  setFormDirty(true);
                  setPrice(event.target.value);
                  setFieldErrors((current) => {
                    if (!current.price) return current;
                    const next = { ...current };
                    delete next.price;
                    return next;
                  });
                }}
                error={Boolean(fieldErrors.price)}
                helperText={fieldErrors.price}
                inputProps={{ min: 0, step: "0.01" }}
                disabled={loading || saving}
              />
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={requestClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={loading || saving}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
    <Dialog open={discardConfirmOpen} onClose={() => setDiscardConfirmOpen(false)} maxWidth="xs" fullWidth>
      <DialogTitle>Discard changes?</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary">Are you sure you want to discard unsaved changes?</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setDiscardConfirmOpen(false)}>Continue Editing</Button>
        <Button color="error" variant="contained" onClick={discardChanges}>Discard</Button>
      </DialogActions>
    </Dialog>
    </>
  );
};

export default ProductPricingDialog;
