/**
 * @file FormDialog.jsx
 * @description Config-driven create/edit dialog used by every master and entity form.
 */
import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import Autocomplete from "@mui/material/Autocomplete";
import { COMMON, STATIC_OPTIONS } from "../../constants/Content.js";
import { useUnsavedChanges } from "../../context/UnsavedChangesContext.jsx";
import { listMaster, resolveApiAssetUrl } from "../../services/api.js";
import { formatTextField, idOf, toOptions } from "../../utils/format.js";
import { Loader } from "./Loader.jsx";
import { FormStack } from "../../theme/styles/common.styles.js";

/** Returns true when a field should render for the current values. */
const isVisible = (field, values, optionMap) => {
  const rule = field.visibleWhen;
  if (!rule) return true;
  const selected = values[rule.field];
  if (rule.equals && !rule.optionAttr) return selected === rule.equals;
  const options = optionMap[field.visibleWhen.field] || optionMap[`${rule.field}Options`] || [];
  const match = options.find((opt) => String(opt.value) === String(selected));
  if (!match) return false;
  return match[rule.optionAttr] === rule.equals;
};

/** Coerces form values to API types. */
const serialize = (fields, values, optionMap, isCreate) => {
  const body = {};
  fields.forEach((field) => {
    if (field.autoSequence && isCreate) return;
    if (!isVisible(field, values, optionMap)) return;
    let value = values[field.name];
    if (field.type === "image") {
      if (typeof File !== "undefined" && value instanceof File) body[field.name] = value;
      return;
    }
    if (field.type === "number") value = value === "" || value === undefined ? undefined : Number(value);
    if (field.type === "switch") value = Boolean(value);
    if (field.type === "select" && value === "") value = undefined;
    if (value !== undefined) body[field.name] = value;
  });
  return body;
};

/** Maps API field errors onto a name->message object. */
const mapErrors = (errors = []) => {
  const next = {};
  (Array.isArray(errors) ? errors : []).forEach((item) => {
    if (item?.field) next[item.field] = item.message;
  });
  return next;
};

const isEmptyValue = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && !value.trim()) ||
  (Array.isArray(value) && value.length === 0);

const validateField = (
  field,
  value,
  values,
  optionMap,
  isCreate,
  existingRows = [],
  currentId,
) => {
  if (!isVisible(field, values, optionMap)) return "";
  if (field.autoSequence && isCreate) return "";
  const required = field.required || (field.requiredOnCreate && isCreate);
  if (required && isEmptyValue(value)) return COMMON.REQUIRED;
  if (isEmptyValue(value)) return "";

  if (field.type === "number") {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return "Enter a valid number.";
    if (field.min !== undefined && numericValue < field.min)
      return `Must be at least ${field.min}.`;
    if (field.max !== undefined && numericValue > field.max)
      return `Must be no more than ${field.max}.`;
  } else if (field.type === "email") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim()))
      return field.validationMessage || "Enter a valid email address.";
  } else if (
    field.minLength !== undefined &&
    String(value).length < field.minLength
  ) {
    return (
      field.validationMessage ||
      `Use at least ${field.minLength} characters.`
    );
  } else if (
    field.maxLength !== undefined &&
    String(value).length > field.maxLength
  ) {
    return (
      field.validationMessage ||
      `Use no more than ${field.maxLength} characters.`
    );
  } else if (field.pattern) {
    if (!new RegExp(field.pattern, field.patternFlags).test(String(value).trim()))
      return field.validationMessage || `Enter a valid ${field.label.toLowerCase()}.`;
  }
  if (field.unique && existingRows.some((row) =>
    idOf(row) !== currentId &&
    String(row[field.name] || "").trim().toLowerCase() ===
      String(value).trim().toLowerCase()
  )) {
    return field.uniqueMessage || `${field.label} already exists.`;
  }
  if (field.uniqueWithin && existingRows.some((row) =>
    idOf(row) !== currentId &&
    String(row[field.uniqueWithin]?._id || row[field.uniqueWithin] || "") === String(values[field.uniqueWithin] || "") &&
    String(row[field.name] || "").trim().toLowerCase() === String(value).trim().toLowerCase()
  )) {
    return field.uniqueMessage || `${field.label} already exists.`;
  }
  return "";
};

const ImageUploadField = ({ label, value, previewUrl, error, onChange }) => {
  const [preview, setPreview] = useState(previewUrl || "");
  const isFile = typeof File !== "undefined" && value instanceof File;

  useEffect(() => {
    if (!isFile) {
      setPreview(previewUrl || "");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(value);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [isFile, previewUrl, value]);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        p: 1.5,
        border: 1,
        borderColor: error ? "error.main" : "divider",
        borderRadius: 2,
        minWidth: 0,
      }}
    >
      {preview ? (
        <Box
          component="img"
          src={preview}
          alt={`${label} preview`}
          sx={{
            width: 76,
            height: 76,
            flexShrink: 0,
            objectFit: "cover",
            borderRadius: 1.5,
            border: 1,
            borderColor: "divider",
            bgcolor: "action.hover",
          }}
        />
      ) : (
        <Box
          aria-hidden="true"
          sx={{
            width: 76,
            height: 76,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: 1.5,
            border: 1,
            borderStyle: "dashed",
            borderColor: "divider",
            bgcolor: "action.hover",
            color: "text.secondary",
            fontSize: 12,
            textAlign: "center",
          }}
        >
          No image
        </Box>
      )}
      <Stack spacing={0.75} sx={{ minWidth: 0 }}>
        <Typography variant="body2" fontWeight={600}>{label}</Typography>
        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
          <Button component="label" size="small" variant="outlined">
            {isFile ? "Change image" : preview ? "Replace image" : "Choose image"}
            <input
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onChange}
            />
          </Button>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 220 }}>
            {isFile ? value.name : preview ? "Current image" : "No file selected"}
          </Typography>
        </Stack>
        <Typography variant="caption" color={error ? "error" : "text.secondary"}>
          {error || "JPEG, PNG, or WebP · up to 5 MB"}
        </Typography>
      </Stack>
    </Box>
  );
};

/** Config-driven form dialog. */
export const FormDialog = ({
  open,
  title,
  fields,
  initialValues,
  onClose,
  onSubmit,
  isBusy,
  extraOptions,
  existingRows = [],
}) => {
  const [values, setValues] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [optionMap, setOptionMap] = useState({});
  const [optionsError, setOptionsError] = useState("");
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const { setUnsavedChanges, clearDialogDirty } = useUnsavedChanges();

  const refs = useMemo(
    () => [...new Set(fields.filter((field) => field.ref).map((field) => field.ref))],
    [fields]
  );

  useEffect(() => {
    if (!open) return;
    const seed = {};
    fields.forEach((field) => {
      const raw = initialValues?.[field.name];
      if (field.type === "switch") seed[field.name] = Boolean(raw);
      else if (field.type === "multiselect") seed[field.name] = (Array.isArray(raw) ? raw : []).map((item) => idOf(item.attribute || item));
      else if (field.type === "select") seed[field.name] = idOf(raw);
      else if (raw === null || raw === undefined) seed[field.name] = "";
      else seed[field.name] =
        field.type === "text"
          ? formatTextField(field.name, raw, field.preserveCase)
          : raw;
    });
    setValues(seed);
    setFieldErrors({});
    setSubmitError("");
    setIsSubmitting(false);
    setIsCancelling(false);
    setDiscardConfirmOpen(false);
    setFormDirty(false);
  }, [open, fields, initialValues]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const load = async () => {
      setLoadingOptions(true);
      setOptionsError("");
      const next = { ...extraOptions };
      try {
        for (const endpoint of refs) {
          const result = await listMaster(endpoint, {
            limit: endpoint === "products" ? 1000 : 100,
            ...(endpoint === "products" ? { includeInactive: false } : {}),
          });
          const rows = (result.data || []).filter((row) => endpoint !== "products" || row.isActive !== false);
          const labelKey = endpoint === "roles"
            ? "roleName"
            : endpoint === "product-attributes"
              ? "attributeName"
              : endpoint === "users"
                ? "email"
              : endpoint === "skills"
                ? "skillName"
                : endpoint === "states"
                  ? "stateName"
                : endpoint === "areas"
                  ? "areaName"
                : endpoint === "products"
                  ? "productName"
                : "name";
          next[endpoint] = toOptions(rows, labelKey);
          next[`${endpoint}Options`] = next[endpoint];
        }
        fields.forEach((field) => {
          if (field.visibleWhen?.field) {
            const source = field.visibleWhen.field;
            const refField = fields.find((item) => item.name === source);
            if (refField?.ref) next[source] = next[refField.ref];
          }
        });
        if (!cancelled) setOptionMap(next);
      } catch (error) {
        if (!cancelled) setOptionsError(error.message || "Unable to load form options.");
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [open, refs, extraOptions, fields]);

  const handleChange = (name, value) => {
    const field = fields.find((item) => item.name === name);
    const normalizedValue =
      field?.type === "text"
        ? formatTextField(name, value, field.preserveCase)
        : value;
    setUnsavedChanges(true);
    setFormDirty(true);
    setValues((current) => ({
      ...current,
      [name]: normalizedValue,
      ...(name === "stateName" ? { districtName: "" } : {}),
    }));
    setFieldErrors((current) => {
      if (!current[name] || !field) return current;
      const error = validateField(
        field,
        normalizedValue,
        { ...values, [name]: normalizedValue },
        optionMap,
        !initialValues?._id,
        existingRows,
        initialValues?._id,
      );
      const next = { ...current };
      if (error) next[name] = error;
      else delete next[name];
      if (name === "stateName") delete next.districtName;
      return next;
    });
    setSubmitError("");
  };

  const handleClose = () => {
    if (isSubmitting || isCancelling) return;
    if (formDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    closeForm();
  };

  const closeForm = () => {
    setIsCancelling(true);
    setUnsavedChanges(false);
    clearDialogDirty();
    onClose();
  };

  const discardChanges = () => {
    setDiscardConfirmOpen(false);
    setFormDirty(false);
    closeForm();
  };

  const handleImageChange = (field, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!supportedTypes.includes(file.type)) {
      setFieldErrors((current) => ({ ...current, [field.name]: "Choose a JPEG, PNG, or WebP image." }));
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((current) => ({ ...current, [field.name]: "Image must be 5 MB or smaller." }));
      event.target.value = "";
      return;
    }
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field.name];
      return next;
    });
    handleChange(field.name, file);
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    const local = {};
    fields.forEach((field) => {
      const error = validateField(
        field,
        values[field.name],
        values,
        optionMap,
        !initialValues?._id,
        existingRows,
        initialValues?._id,
      );
      if (error) local[field.name] = error;
    });
    setFieldErrors(local);
    setSubmitError("");
    if (Object.keys(local).length) {
      return;
    }
    try {
      setIsSubmitting(true);
      await onSubmit(
        serialize(fields, values, optionMap, !initialValues?._id),
      );
      setUnsavedChanges(false);
      clearDialogDirty();
    } catch (err) {
      const responseData = err.response?.data;
      setFieldErrors(mapErrors(responseData?.errors || err.errors));
      setSubmitError(
        responseData?.message ||
          err.message ||
          "Unable to save this record.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {submitError ? <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert> : null}
        {optionsError ? <Alert severity="error" sx={{ mb: 2 }}>{optionsError}</Alert> : null}
        <FormStack>
          {fields.map((field) => {
            if (field.autoSequence && !initialValues?._id) return null;
            if (!isVisible(field, values, optionMap)) return null;
            if (field.ref && loadingOptions) {
              return <Loader key={field.name} fullScreen={false} minHeight={56} />;
            }
            if (field.type === "switch") {
              return (
                <FormControlLabel
                  key={field.name}
                  control={
                    <Switch
                      checked={Boolean(values[field.name])}
                      onChange={(event) => handleChange(field.name, event.target.checked)}
                    />
                  }
                  label={field.label}
                />
              );
            }
            if (field.type === "image") {
              return (
                <ImageUploadField
                  key={field.name}
                  label={field.label}
                  value={values[field.name]}
                  previewUrl={resolveApiAssetUrl(initialValues?.[field.previewField])}
                  error={fieldErrors[field.name]}
                  onChange={(event) => handleImageChange(field, event)}
                />
              );
            }
            let options =
              (field.ref && optionMap[field.ref]) ||
              (field.optionsKey && (optionMap[field.optionsKey] || STATIC_OPTIONS[field.optionsKey])) ||
              [];
            if (field.filterBy && field.filterOptionAttr) {
              options = options.filter(
                (option) =>
                  String(option[field.filterOptionAttr] || "") ===
                  String(values[field.filterBy] || ""),
              );
            }
            const required = field.required || (field.requiredOnCreate && !initialValues?._id);
            if (field.type === "multiselect") {
              const selectedValues = Array.isArray(values[field.name]) ? values[field.name] : [];
              return (
                <Box
                  key={field.name}
                  sx={{
                    px: 0,
                    py: 0,
                  }}
                >
                  <Typography variant="caption" color={fieldErrors[field.name] ? "error" : "text.secondary"} sx={{ display: "block", mb: 0.5, fontWeight: 700 }}>
                    {field.label}{required ? " *" : ""}
                  </Typography>
                  <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap">
                    {options.map((option) => {
                      const checked = selectedValues.includes(option.value);
                      return (
                        <FormControlLabel
                          key={option.value}
                          control={
                            <Checkbox
                              size="small"
                              checked={checked}
                              disabled={Boolean(field.ref && loadingOptions) || isBusy}
                              onChange={(event) => {
                                const next = event.target.checked
                                  ? [...selectedValues, option.value]
                                  : selectedValues.filter((value) => value !== option.value);
                                handleChange(field.name, next);
                              }}
                            />
                          }
                          label={option.label}
                        />
                      );
                    })}
                  </Stack>
                  {fieldErrors[field.name] ? <Typography variant="caption" color="error">{fieldErrors[field.name]}</Typography> : null}
                </Box>
              );
            }
            if (field.searchable && field.type === "select") {
              const selectedOption = options.find((option) => String(option.value) === String(values[field.name])) || null;
              return (
                <Autocomplete
                  key={field.name}
                  options={options}
                  value={selectedOption}
                  onChange={(_event, option) => handleChange(field.name, option?.value || "")}
                  getOptionLabel={(option) => option?.label || ""}
                  isOptionEqualToValue={(option, value) => String(option.value) === String(value.value)}
                  disabled={Boolean(field.ref && loadingOptions) || isBusy}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label={field.label}
                      required={required}
                      error={Boolean(fieldErrors[field.name])}
                      helperText={fieldErrors[field.name] || field.helperText}
                    />
                  )}
                />
              );
            }
            return (
              <TextField
                key={field.name}
                label={field.label}
                type={field.type === "number" ? "number" : field.type === "password" ? "password" : field.type === "time" ? "time" : field.type === "date" ? "date" : field.type === "email" ? "email" : field.type === "tel" ? "tel" : "text"}
                value={values[field.name] ?? ""}
                onChange={(event) => handleChange(field.name, (field.type === "tel" || field.name === "hsnSac") ? event.target.value.replace(/\D/g, "").slice(0, field.maxLength || 10) : event.target.value)}
                required={required}
                error={Boolean(fieldErrors[field.name])}
                helperText={fieldErrors[field.name] || field.helperText}
                select={field.type === "select" || field.type === "multiselect"}
                disabled={Boolean(field.ref && loadingOptions)}
                SelectProps={field.type === "multiselect" ? { multiple: true } : undefined}
                InputLabelProps={field.type === "date" || field.type === "time" ? { shrink: true } : undefined}
                inputProps={{
                  ...(field.min !== undefined ? { min: field.min } : {}),
                  ...(field.max !== undefined ? { max: field.max } : {}),
                  ...(field.step !== undefined ? { step: field.step } : {}),
                  ...(field.maxLength !== undefined ? { maxLength: field.maxLength } : {}),
                  ...((field.type === "tel" || field.name === "hsnSac") ? { inputMode: "numeric" } : {}),
                }}
              >
                {field.type === "select" || field.type === "multiselect"
                  ? [
                      ...(field.type === "select" ? [<MenuItem key="empty" value="">—</MenuItem>] : []),
                      ...options.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {field.type === "multiselect" ? <Checkbox checked={Array.isArray(values[field.name]) && values[field.name].includes(opt.value)} size="small" /> : null}
                          {opt.label}
                        </MenuItem>
                      )),
                    ]
                  : null}
              </TextField>
            );
          })}
        </FormStack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={isSubmitting || isCancelling}>
          {isCancelling ? "Cancelling..." : COMMON.CANCEL}
        </Button>
          <Button variant="contained" onClick={handleSubmit} disabled={isBusy || loadingOptions || isSubmitting}>
          {isSubmitting ? "Saving..." : COMMON.SAVE}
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

export default FormDialog;
