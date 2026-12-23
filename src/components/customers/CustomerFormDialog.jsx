import { useEffect, useId, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Autocomplete from "@mui/material/Autocomplete";
import Drawer from "@mui/material/Drawer";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import InputBase from "@mui/material/InputBase";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import Paper from "@mui/material/Paper";
import { alpha, useTheme } from "@mui/material/styles";
import Close from "@mui/icons-material/Close";
import ArrowDropDown from "@mui/icons-material/ArrowDropDown";
import PersonOutline from "@mui/icons-material/PersonOutline";
import PersonAddAlt1Outlined from "@mui/icons-material/PersonAddAlt1Outlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import ErrorOutline from "@mui/icons-material/ErrorOutline";
import VerifiedOutlined from "@mui/icons-material/VerifiedOutlined";
import CheckCircle from "@mui/icons-material/CheckCircle";
import { COMMON, CUSTOMERS } from "../../constants/Content.js";
import {
  createAddress,
  createCustomer,
  listCustomers,
  listStateOptions,
} from "../../services/api.js";
import { formatTextField, idOf } from "../../utils/format.js";

const sentenceCase = (value = "") =>
  String(value).toLowerCase().replace(/^./, (character) => character.toUpperCase());

export const sanitizeDigits = (value, maxLength) =>
  value.replace(/\D/g, "").slice(0, maxLength);
export const sanitizeLetters = (value) =>
  value.replace(/[^\p{L}\s.'-]/gu, "");
const sanitizeAddressText = (value) =>
  value.replace(/[^\p{L}\p{N}\s.,\/#-]/gu, "");

export const useLocationCatalog = () => {
  const [catalog, setCatalog] = useState({
    states: [],
    districts: [],
    cities: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    listStateOptions()
      .then((result) => {
        if (!active) return;
        const data = result.data || {};
        setCatalog({
          states: data.states || [],
          districts: data.districts || [],
          cities: data.cities || [],
        });
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError?.message || "Unable to load operating locations.");
        setCatalog({ states: [], districts: [], cities: [] });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { ...catalog, loading, error };
};

export const locationSelectionFromOption = (option) => {
  if (typeof option === "string") return { city: option };
  return {
    city: option?.cityName || "",
    district: option?.districtName || "",
    state: option?.stateName || "",
    pincode: option?.pincode || option?.pinCode || option?.postalCode || "",
  };
};

export const LineTextField = ({
  label,
  value,
  onChange,
  type = "text",
  error,
  required,
  inputProps = {},
  select = false,
  children,
  renderValue,
  disabled = false,
  sx = {},
  autocompleteProps = null,
  onOptionChange,
  onBlur,
}) => {
  const theme = useTheme();
  const helperTextId = useId();
  const [isFocused, setIsFocused] = useState(false);
  const hasError = Boolean(error);
  const isFloating = isFocused || Boolean(value);

  return (
    <Box
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        minWidth: 0,
        pt: "16px",
        ...sx,
      }}
    >
      <Stack
        direction="row"
        spacing={0.75}
        alignItems="center"
        sx={{
          position: "absolute",
          left: 0,
          top: isFloating ? 0 : "22px",
          pointerEvents: "none",
          transition: "top 160ms ease, color 160ms ease, font-size 160ms ease",
          zIndex: 1,
        }}
      >
        <Typography
          component="label"
          sx={{
            fontSize: isFloating ? "11.5px" : "14px",
            fontWeight: 500,
            color: hasError
              ? theme.palette.error.main
              : disabled
                ? theme.palette.text.disabled
                : isFloating
                  ? theme.palette.primary.main
                  : theme.palette.text.secondary,
            whiteSpace: "nowrap",
          }}
        >
          {label}
          {required ? (
            <Box
              component="span"
              sx={(currentTheme) => ({
                color: currentTheme.palette.error.main,
                marginLeft: currentTheme.spacing(0.5),
              })}
            >
              *
            </Box>
          ) : null}
        </Typography>
        {hasError ? (
          <Tooltip title={error} arrow componentsProps={{ tooltip: { sx: { fontSize: "16px" } } }}>
            <Box
              component="span"
              role="img"
              aria-label={`Validation error: ${error}`}
              tabIndex={0}
              sx={{ display: "inline-flex", cursor: "help", pointerEvents: "auto" }}
            >
              <ErrorOutline sx={{ color: theme.palette.error.main, fontSize: 16 }} />
            </Box>
          </Tooltip>
        ) : null}
      </Stack>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          bgcolor: "transparent",
          borderBottom: hasError || isFocused ? "2px solid" : "1.5px solid",
          borderColor: hasError
            ? theme.palette.error.main
            : isFocused
              ? theme.palette.primary.main
              : theme.palette.divider,
          py: 0.5,
          minHeight: 36,
          transition: "border-color 160ms ease",
        }}
      >
        {select ? (
          <Select
            value={value}
            onChange={onChange}
            renderValue={renderValue}
            onOpen={() => setIsFocused(true)}
            onClose={() => setIsFocused(false)}
            disabled={disabled}
            variant="standard"
            disableUnderline
            inputProps={{ "aria-label": label }}
            MenuProps={{
              PaperProps: {
                sx: { "& .MuiMenuItem-root": { fontSize: "16px" } },
              },
            }}
            sx={{
              flex: 1,
              fontSize: "16px",
              fontWeight: 400,
              color: disabled ? "text.disabled" : "text.primary",
              "& .MuiSelect-select": { p: 0, py: 0.25 },
              "& .MuiSvgIcon-root": {
                color: disabled ? theme.palette.action.disabled : theme.palette.primary.main,
              },
            }}
          >
            {children}
          </Select>
        ) : autocompleteProps ? (
          <Autocomplete
            {...autocompleteProps}
            freeSolo
            forcePopupIcon
            popupIcon={<ArrowDropDown sx={{ fontSize: 24 }} />}
            componentsProps={{
              paper: {
                sx: {
                  marginTop: "6px",
                  
                  border: `1px solid ${theme.palette.divider}`,
                  boxShadow: theme.palette.shadows.raised,
                  minWidth: 200,
                },
              },
            }}
            ListboxProps={{
              sx: {
                p: 0.75,
                "& .MuiAutocomplete-option": {
                  borderRadius: theme.shape.borderRadiusSm,
                  fontSize: "16px",
                  minHeight: 38,
                  "&.Mui-focused": {
                    backgroundColor: theme.palette.tint.primary,
                  },
                  "&[aria-selected='true']": {
                    backgroundColor: theme.palette.tint.primary,
                  },
                  "&[aria-selected='true']:hover": {
                    backgroundColor: theme.palette.tint.primaryStrong,
                  },
                  "& .MuiTypography-root": {
                    fontSize: "16px",
                  },
                },
              },
            }}
            inputValue={value}
            onInputChange={(_event, nextValue, reason) => {
              if (reason === "input" || reason === "clear") {
                onChange({ target: { value: nextValue } });
              }
            }}
            onChange={(_event, option) => onOptionChange?.(option)}
            disabled={disabled}
            sx={{
              width: "100%",
              "& .MuiAutocomplete-inputRoot": {
                width: "100%",
              },
              "& .MuiAutocomplete-popupIndicator": {
                width: 24,
                height: 24,
                p: 0,
                mr: 0,
              },
            }}
            renderInput={(params) => (
              <InputBase
                ref={params.InputProps.ref}
                endAdornment={params.InputProps.endAdornment}
                type={type}
                value={params.inputProps.value}
                onChange={params.inputProps.onChange}
                onFocus={() => setIsFocused(true)}
                onBlur={(event) => {
                  params.inputProps.onBlur?.(event);
                  setIsFocused(false);
                  onBlur?.();
                }}
                disabled={disabled}
                inputProps={{
                  ...params.inputProps,
                  ...inputProps,
                  "aria-label": label,
                  "aria-invalid": hasError,
                  "aria-describedby": hasError ? helperTextId : undefined,
                }}
                sx={{
                  flex: 1,
                  width: "100%",
                  fontSize: "16px",
                  fontWeight: 400,
                  color: disabled ? "text.disabled" : "text.primary",
                  "&.Mui-disabled": { color: "text.disabled" },
                  "& input": {
                    p: 0,
                    py: 0.25,
                    userSelect: disabled ? "none" : "text",
                    WebkitUserSelect: disabled ? "none" : "text",
                  },
                  "& .MuiAutocomplete-endAdornment .MuiSvgIcon-root": {
                    color: disabled ? theme.palette.action.disabled : theme.palette.primary.main,
                  },
                }}
              />
            )}
          />
        ) : (
          <InputBase
            type={type}
            value={value}
            onChange={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
              setIsFocused(false);
              onBlur?.();
            }}
            disabled={disabled}
            inputProps={{
              ...inputProps,
              "aria-label": label,
              "aria-invalid": hasError,
              "aria-describedby": hasError ? helperTextId : undefined,
            }}
            sx={{
              flex: 1,
              fontSize: "16px",
              fontWeight: 400,
              color: disabled ? "text.disabled" : "text.primary",
              "&.Mui-disabled": { color: "text.disabled" },
              "& input": {
                p: 0,
                py: 0.25,
                userSelect: disabled ? "none" : "text",
                WebkitUserSelect: disabled ? "none" : "text",
              },
            }}
          />
        )}
      </Box>
      {hasError ? (
        <Typography
          id={helperTextId}
          variant="caption"
          color="error"
          role="alert"
          sx={{ display: "block", mt: 0.5, lineHeight: 1.3 }}
        >
          {error}
        </Typography>
      ) : null}
    </Box>
  );
};

const CustomerSuggestions = ({ customers, onSelect }) => (
  <Paper
    role="listbox"
    aria-label="Matching customers"
    elevation={8}
    sx={{
      position: "absolute",
      top: "calc(100% + 6px)",
      left: 0,
      right: 0,
      zIndex: (theme) => theme.zIndex.modal + 1,
      overflow: "hidden",
      border: "1px solid",
      borderColor: "divider",
    }}
  >
    {customers.map((customer) => (
      <MenuItem
        key={idOf(customer)}
        role="option"
        onClick={() => onSelect(customer)}
        sx={{ alignItems: "flex-start", py: 1 }}
      >
        <Stack spacing={0.25} sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: "16px", fontWeight: 600 }}>
            {customer.fullName}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {customer.mobile}
          </Typography>
        </Stack>
      </MenuItem>
    ))}
  </Paper>
);

const updateFieldError = (errorsSetter, field, value, validate) => {
  errorsSetter((current) => {
    if (!current[field]) return current;
    const error = validate({ [field]: value })[field];
    if (error) return { ...current, [field]: error };
    const next = { ...current };
    delete next[field];
    return next;
  });
};

const updateField = (setter, errorsSetter, field, value, validate) => {
  setter((current) => ({ ...current, [field]: value }));
  updateFieldError(errorsSetter, field, value, validate);
};

const EMAIL_PATTERN =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

export const validateCustomerDetails = (customerDetails, existingCustomers = []) => {
  const errors = {};
  const fullName = String(customerDetails?.fullName || "").trim();
  if (!fullName) {
    errors.fullName = "Full name is required";
  } else if (!/^[^\d\s][\p{L}\s.'-]*$/u.test(fullName)) {
    errors.fullName = "Enter a valid full name";
  }
  const mobile = String(customerDetails?.mobile || "").trim();
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    errors.mobile = "Enter a valid 10-digit mobile number";
  } else if (existingCustomers.some((customer) =>
    [customer.mobile, customer.alternateMobile].some(
      (value) => String(value || "").trim() === mobile,
    )
  )) {
    errors.mobile = "A customer with this mobile number already exists";
  }
  const alternateMobile = String(customerDetails?.alternateMobile || "").trim();
  if (alternateMobile && !/^[6-9]\d{9}$/.test(alternateMobile)) {
    errors.alternateMobile = "Enter a valid 10-digit alternate mobile number";
  } else if (alternateMobile && existingCustomers.some((customer) =>
    [customer.mobile, customer.alternateMobile].some(
      (value) => String(value || "").trim() === alternateMobile,
    )
  )) {
    errors.alternateMobile = "A customer with this alternate mobile number already exists";
  }
  const email = String(customerDetails?.email || "").trim();
  if (email && (email.length > 254 || !EMAIL_PATTERN.test(email))) {
    errors.email = "Enter a valid email address";
  } else if (email && existingCustomers.some((customer) =>
    String(customer.email || "").trim().toLowerCase() === email.toLowerCase()
  )) {
    errors.email = "A customer with this email already exists";
  }
  return errors;
};

export const validateAddressDetails = (addressDetails) => {
  const errors = {};
  const fieldValues = Object.fromEntries(
    CUSTOMERS.ADDRESS_FIELDS.map((field) => [
      field.name,
      String(addressDetails?.[field.name] ?? "").trim(),
    ])
  );

  for (const field of CUSTOMERS.ADDRESS_FIELDS) {
    if (field.required && !fieldValues[field.name]) {
      errors[field.name] =
        field.name === "doorNo"
          ? "House/Flat number is required"
          : `${field.label} is required`;
    }
  }

  const city = fieldValues.city;
  const state = fieldValues.state;
  const area = fieldValues.area;
  const street = fieldValues.street;
  const district = fieldValues.district;
  const pincode = fieldValues.pincode;

  if (city && !/^[\p{L}][\p{L}\s.'-]*$/u.test(city)) {
    errors.city = "Enter a valid city";
  }
  if (state && !/^[\p{L}][\p{L}\s.'-]*$/u.test(state)) {
    errors.state = "Enter a valid state";
  }
  if (district && !/^[\p{L}][\p{L}\s.'-]*$/u.test(district)) {
    errors.district = "Enter a valid district";
  }
  if (area && !/^(?=.*\p{L})[\p{L}\d\s.'-]+$/u.test(area)) {
    errors.area = "Area must contain at least one letter (for example, Area 51)";
  }
  if (street && !/^(?=.*\p{L})[\p{L}\d\s.'-]+$/u.test(street)) {
    errors.street = "Street must contain at least one letter (for example, West Street)";
  }
  if (pincode && !/^\d{6}$/.test(pincode)) {
    errors.pincode = "Pincode must contain exactly 6 digits";
  }
  return errors;
};

export const validateCustomerEntry = (customerDetails, addressDetails, existingCustomers = []) => ({
  ...validateCustomerDetails(customerDetails, existingCustomers),
  ...validateAddressDetails(addressDetails),
});

export const CustomerEntryForm = ({
  customerDetails,
  setCustomerDetails,
  addressDetails,
  setAddressDetails,
  errors,
  setErrors,
  customerSavedAddresses = [],
  matchedCustomers = [],
  customerSuggestionAnchor,
  existingCustomers = [],
  onSelectCustomer,
  onClearCustomer,
  addressTitle = "Delivery location address",
  addressLabels = ["HOME", "OFFICE"],
}) => {
  const theme = useTheme();
  const locationCatalog = useLocationCatalog();
  const districtOptions = locationCatalog.districts.filter(
    (district) => district.stateName === addressDetails.state,
  );

  const setCustomerField = (field, value) =>
    updateField(
      setCustomerDetails,
      setErrors,
      field,
      formatTextField(field, value),
      (details) => validateCustomerDetails(details, existingCustomers),
    );
  const setAddressField = (field, value) => {
    const formattedValue = formatTextField(field, value);
    setAddressDetails((current) => ({
      ...current,
      [field]: formattedValue,
      addressId: null,
    }));
    updateFieldError(setErrors, field, formattedValue, validateAddressDetails);
  };
  const setStateField = (value) => {
    const formattedValue = formatTextField("state", value);
    setAddressDetails((current) => ({
      ...current,
      state: formattedValue,
      district: "",
      addressId: null,
    }));
    updateFieldError(setErrors, "state", formattedValue, validateAddressDetails);
    setErrors((current) => {
      const next = { ...current };
      delete next.district;
      return next;
    });
  };
  const selectedSavedAddress =
    customerSavedAddresses.find(
      (address) => address._id === addressDetails.addressId,
    ) || null;
  const formatSavedAddress = (address) => {
    const label = sentenceCase(address.label || "Saved address");
    const location = [address.doorNo, address.street, address.city]
      .filter(Boolean)
      .join(", ");
    return location ? `${label} · ${location}` : label;
  };
  const formatAddressLocation = (address) =>
    [
      address.doorNo,
      address.apartmentName,
      address.street,
      address.area,
      address.city,
      address.district,
      address.state,
      address.pincode,
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {customerDetails.customerId ? (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            px: 2,
            py: 1.25,
            borderRadius: "10px",
            border: "1px solid",
            borderColor: "primary.main",
            bgcolor: alpha(theme.palette.primary.main, 0.06),
          }}
        >
          <Stack direction="row" alignItems="center" gap="8px" sx={{ minWidth: 0 }}>
            <VerifiedOutlined sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={700} color="text.primary" noWrap>
                {customerDetails.fullName}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                Saved profile · {customerDetails.mobile}
              </Typography>
            </Box>
          </Stack>
          {onClearCustomer ? (
            <Button
              size="small"
              variant="text"
              color="inherit"
              onClick={onClearCustomer}
              sx={{
                flexShrink: 0,
                fontSize: "12px",
                fontWeight: 600,
                color: "text.secondary",
                minWidth: "auto",
                px: 1,
              }}
            >
              Clear
            </Button>
          ) : null}
        </Box>
      ) : null}

      <Box
        sx={{
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "12px",
          p: { xs: 2, sm: 2.5 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: "6px", mb: "16px" }}>
          <PersonOutline sx={{ color: theme.palette.primary.main, fontSize: 20 }} />
          <Typography sx={{ fontSize: "15px", fontWeight: 700, color: "text.primary", lineHeight: 1.3 }}>
            Contact information
          </Typography>
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            columnGap: "16px",
            rowGap: "8px",
          }}
        >
          <Box sx={{ position: "relative", minWidth: 0 }}>
            <LineTextField
              label="Full name"
              value={customerDetails.fullName}
              onChange={(event) => setCustomerField("fullName", sanitizeLetters(event.target.value))}
              error={errors.fullName}
              required
              disabled={Boolean(customerDetails.customerId)}
            />
            {customerSuggestionAnchor === "fullName" && matchedCustomers.length && onSelectCustomer ? (
              <CustomerSuggestions customers={matchedCustomers} onSelect={onSelectCustomer} />
            ) : null}
          </Box>
          <Box sx={{ position: "relative", minWidth: 0 }}>
            <LineTextField
              label="Mobile"
              value={customerDetails.mobile}
              onChange={(event) => setCustomerField("mobile", sanitizeDigits(event.target.value, 10))}
              error={errors.mobile}
              required
              disabled={Boolean(customerDetails.customerId)}
              inputProps={{ maxLength: 10, inputMode: "numeric", pattern: "[6-9][0-9]{9}" }}
            />
            {customerSuggestionAnchor === "mobile" && matchedCustomers.length && onSelectCustomer ? (
              <CustomerSuggestions customers={matchedCustomers} onSelect={onSelectCustomer} />
            ) : null}
          </Box>
          <LineTextField
            label="Alternate mobile"
            value={customerDetails.alternateMobile}
            onChange={(event) => setCustomerField("alternateMobile", sanitizeDigits(event.target.value, 10))}
            error={errors.alternateMobile}
            disabled={Boolean(customerDetails.customerId)}
            inputProps={{ maxLength: 10, inputMode: "numeric", pattern: "[6-9][0-9]{9}" }}
          />
          <LineTextField
            label="Email"
            type="email"
            value={customerDetails.email}
            onChange={(event) => setCustomerField("email", event.target.value)}
            error={errors.email}
            disabled={Boolean(customerDetails.customerId)}
            inputProps={{ maxLength: 254, autoComplete: "email" }}
          />
        </Box>
      </Box>

      <Box
        sx={{
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "12px",
          p: { xs: 2, sm: 2.5 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: "6px", mb: "16px" }}>
          <LocationOnOutlined sx={{ color: theme.palette.primary.main, fontSize: 20 }} />
          <Typography sx={{ fontSize: "15px", fontWeight: 700, color: "text.primary", lineHeight: 1.3 }}>
            {addressTitle}
          </Typography>
        </Box>

        {customerSavedAddresses.length > 0 ? (
          <Box
            sx={{
              mb: "16px",
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ mb: 0.5, minWidth: 0 }}
            >
              <Typography sx={{ fontSize: "14px", fontWeight: 500, color: "primary.main" }}>
                Saved address
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {customerSavedAddresses.length} available
              </Typography>
            </Stack>
            <Autocomplete
              options={customerSavedAddresses}
              value={selectedSavedAddress}
              onChange={(_, selectedAddress) => {
                if (!selectedAddress) {
                  setAddressDetails((current) => ({ ...current, addressId: null }));
                  return;
                }
                setAddressDetails({
                  doorNo: selectedAddress.doorNo || "",
                  apartmentName: selectedAddress.apartmentName || "",
                  street: selectedAddress.street || "",
                  area: selectedAddress.area || "",
                  city: selectedAddress.city || "",
                  district: selectedAddress.district || "",
                  state: selectedAddress.state || "",
                  pincode: selectedAddress.pincode || "",
                  landmark: selectedAddress.landmark || "",
                  label: selectedAddress.label || "",
                  addressId: selectedAddress._id,
                });
                setErrors({});
              }}
              getOptionLabel={formatSavedAddress}
              isOptionEqualToValue={(option, value) => option._id === value._id}
              filterOptions={(options, { inputValue }) => {
                const query = inputValue.trim().toLowerCase();
                if (!query) return options;
                return options.filter((address) =>
                  [
                    address.label,
                    address.doorNo,
                    address.apartmentName,
                    address.street,
                    address.area,
                    address.city,
                    address.state,
                    address.pincode,
                  ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase()
                    .includes(query),
                );
              }}
              noOptionsText="No matching saved addresses"
              ListboxProps={{
                sx: {
                  maxHeight: 280,
                  overflowY: "auto",
                  py: 0.5,
                },
              }}
              renderOption={(optionProps, address, { selected }) => (
                <Box
                  component="li"
                  {...optionProps}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1.5,
                    px: 1.5,
                    py: 1.25,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                    bgcolor: selected
                      ? alpha(theme.palette.primary.main, 0.06)
                      : "background.paper",
                    "&:hover, &.Mui-focused": {
                      bgcolor: selected
                        ? alpha(theme.palette.primary.main, 0.09)
                        : "action.hover",
                    },
                    "&:last-of-type": { borderBottom: 0 },
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 0.25 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary" }}>
                        {sentenceCase(address.label || "Saved address")}
                      </Typography>
                      {address.isDefault ? (
                        <Typography variant="caption" sx={{ color: "primary.main", fontWeight: 600 }}>
                          Default
                        </Typography>
                      ) : null}
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      {formatAddressLocation(address)}
                    </Typography>
                  </Box>
                  {selected ? (
                    <CheckCircle
                      sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }}
                    />
                  ) : null}
                </Box>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Choose or search an address"
                  variant="standard"
                  sx={{
                    "& .MuiInputBase-root": {
                      minHeight: 36,
                      fontSize: "16px",
                      color: "text.primary",
                      py: 0.5,
                    },
                    "& .MuiInput-root:before": {
                      borderBottomColor: "divider",
                      borderBottomWidth: "1.5px",
                    },
                    "& .MuiInput-root:hover:not(.Mui-disabled):before": {
                      borderBottomColor: "text.secondary",
                    },
                    "& .MuiInput-root:after": {
                      borderBottomColor: "primary.main",
                      borderBottomWidth: 2,
                    },
                    "& .MuiAutocomplete-input": {
                      py: 0.25,
                    },
                  }}
                />
              )}
            />
          </Box>
        ) : null}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            columnGap: "16px",
            rowGap: "8px",
          }}
        >
          <LineTextField
            label="Address type"
            select
            value={addressDetails.label}
            onChange={(event) => setAddressField("label", event.target.value)}
            disabled={Boolean(selectedSavedAddress)}
          >
            <MenuItem value="" disabled sx={{ fontSize: "16px" }}>Select address type</MenuItem>
            {addressLabels.map((label) => (
              <MenuItem key={label} value={label} sx={{ fontSize: "16px" }}>
                {sentenceCase(label)}
              </MenuItem>
            ))}
          </LineTextField>
          <LineTextField
            label="Door no."
            value={addressDetails.doorNo}
            onChange={(event) => setAddressField("doorNo", sanitizeAddressText(event.target.value))}
            error={errors.doorNo}
            required
            disabled={Boolean(selectedSavedAddress)}
          />
          <LineTextField
            label="Apartment"
            value={addressDetails.apartmentName}
            onChange={(event) => setAddressField("apartmentName", sanitizeAddressText(event.target.value))}
            disabled={Boolean(selectedSavedAddress)}
          />
          <LineTextField
            label="Street"
            value={addressDetails.street}
            onChange={(event) => setAddressField("street", sanitizeAddressText(event.target.value))}
            error={errors.street}
            required
            disabled={Boolean(selectedSavedAddress)}
          />
          <LineTextField
            label="Area"
            value={addressDetails.area}
            onChange={(event) => setAddressField("area", sanitizeAddressText(event.target.value))}
            error={errors.area}
            required
            disabled={Boolean(selectedSavedAddress)}
          />
          <Box sx={{ display: "contents" }}>
            <LineTextField
              label="City"
              value={addressDetails.city}
              onChange={(event) => setAddressField("city", sanitizeLetters(event.target.value))}
              error={errors.city}
              required
              disabled={Boolean(selectedSavedAddress)}
              autocompleteProps={{
                options: locationCatalog.cities,
                loading: locationCatalog.loading,
                getOptionLabel: (option) =>
                  typeof option === "string" ? option : option.cityName || "",
                isOptionEqualToValue: (option, value) =>
                  String(option._id || option) ===
                  String(value._id || value),
                noOptionsText: locationCatalog.error
                  ? "Unable to load operating locations"
                  : locationCatalog.loading
                    ? "Loading cities..."
                    : "No matching cities",
                renderOption: (optionProps, option) => (
                  <Box component="li" {...optionProps} key={option._id}>
                    <Typography variant="body2" fontWeight={600}>
                      {option.cityName}
                    </Typography>
                  </Box>
                ),
              }}
              onOptionChange={(selected) => {
                if (!selected) return;
                const location = locationSelectionFromOption(selected);
                setAddressDetails((current) => ({
                  ...current,
                  city: location.city,
                  district: location.district || current.district,
                  state: location.state || current.state,
                  pincode: location.pincode || current.pincode,
                  addressId: null,
                }));
                setErrors((current) => {
                  const next = { ...current };
                  delete next.city;
                  if (location.district) delete next.district;
                  if (location.state) delete next.state;
                  if (location.pincode) delete next.pincode;
                  return next;
                });
              }}
              onBlur={() => {
                const typedCity = String(addressDetails.city || "").trim().toLowerCase();
                const matchedCity = locationCatalog.cities.find(
                  (option) => String(option.cityName || "").trim().toLowerCase() === typedCity,
                );
                if (!matchedCity) return;
                const location = locationSelectionFromOption(matchedCity);
                setAddressDetails((current) => ({
                  ...current,
                  city: location.city,
                  district: location.district || current.district,
                  state: location.state || current.state,
                  pincode: location.pincode || current.pincode,
                  addressId: null,
                }));
              }}
            />
          </Box>
          <LineTextField
            label="District"
            value={addressDetails.district}
            onChange={(event) => setAddressField("district", sanitizeLetters(event.target.value))}
            error={errors.district}
            required
            disabled={Boolean(selectedSavedAddress || (addressDetails.city && addressDetails.pincode))}
            sx={{ order: 6 }}
            autocompleteProps={{
              options: districtOptions,
              loading: locationCatalog.loading,
              getOptionLabel: (option) =>
                typeof option === "string" ? option : option.districtName || "",
              isOptionEqualToValue: (option, value) =>
                String(option._id || option) === String(value._id || value),
              noOptionsText: locationCatalog.error
                ? "Unable to load operating locations"
                : locationCatalog.loading
                  ? "Loading districts..."
                  : "No matching districts",
              renderOption: (optionProps, option) => (
                <Box component="li" {...optionProps} key={option._id || option.districtName}>
                  <Typography variant="body2" fontWeight={600}>
                    {option.districtName}
                  </Typography>
                </Box>
              ),
            }}
            onOptionChange={(selected) => {
              if (!selected) return;
              setAddressField(
                "district",
                typeof selected === "string" ? selected : selected.districtName || "",
              );
            }}
          />
          <LineTextField
            label="State"
            value={addressDetails.state}
            onChange={(event) => setStateField(sanitizeLetters(event.target.value))}
            error={errors.state}
            required
            disabled={Boolean(selectedSavedAddress || addressDetails.city)}
            sx={{ order: 7 }}
            autocompleteProps={{
              options: locationCatalog.states,
              loading: locationCatalog.loading,
              getOptionLabel: (option) =>
                typeof option === "string" ? option : option.stateName || "",
              isOptionEqualToValue: (option, value) =>
                String(option._id || option) === String(value._id || value),
              noOptionsText: locationCatalog.error
                ? "Unable to load operating locations"
                : locationCatalog.loading
                  ? "Loading states..."
                  : "No matching states",
              renderOption: (optionProps, option) => (
                <Box component="li" {...optionProps} key={option._id || option.stateName}>
                  <Typography variant="body2" fontWeight={600}>
                    {option.stateName}
                  </Typography>
                </Box>
              ),
            }}
            onOptionChange={(selected) => {
              if (!selected) return;
              setStateField(
                typeof selected === "string" ? selected : selected.stateName || "",
              );
            }}
          />
          <LineTextField
            label="Pincode"
            value={addressDetails.pincode}
            onChange={(event) => setAddressField("pincode", sanitizeDigits(event.target.value, 6))}
            error={errors.pincode}
            required
            disabled={Boolean(selectedSavedAddress || addressDetails.city)}
            inputProps={{ maxLength: 6, inputMode: "numeric", pattern: "[0-9]{6}" }}
            sx={{ order: 8 }}
          />
          <LineTextField
            label="Landmark"
            value={addressDetails.landmark || ""}
            onChange={(event) => setAddressField("landmark", sanitizeAddressText(event.target.value))}
            disabled={Boolean(selectedSavedAddress)}
            sx={{ order: 9 }}
          />
        </Box>
      </Box>
    </Box>
  );
};

const initialCustomer = {
  fullName: "",
  mobile: "",
  alternateMobile: "",
  email: "",
};
const initialAddress = {
  label: "HOME",
  landmark: "",
  apartmentName: "",
  doorNo: "",
  street: "",
  area: "",
  city: "",
  district: "",
  state: "",
  pincode: "",
};

export const CustomerFormDialog = ({ open, onClose, onSaved, onCreateOrder }) => {
  const [customerDetails, setCustomerDetails] = useState(initialCustomer);
  const [addressDetails, setAddressDetails] = useState(initialAddress);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedCustomer, setSavedCustomer] = useState(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCustomerDetails(initialCustomer);
    setAddressDetails(initialAddress);
    setFieldErrors({});
    setFormError("");
    setSavedCustomer(null);
    setDiscardConfirmOpen(false);
  }, [open]);

  const isDirty =
    JSON.stringify(customerDetails) !== JSON.stringify(initialCustomer) ||
    JSON.stringify(addressDetails) !== JSON.stringify(initialAddress);
  const close = () => {
    if (busy) return;
    if (savedCustomer || !isDirty) {
      onClose();
      return;
    }
    setDiscardConfirmOpen(true);
  };
  const discard = () => {
    setDiscardConfirmOpen(false);
    onClose();
  };
  const setEntryErrors = (nextErrors) => {
    setFieldErrors((current) =>
      typeof nextErrors === "function" ? nextErrors(current) : nextErrors,
    );
    setFormError("");
  };
  const save = async () => {
    const email = customerDetails.email.trim();
    setFormError("");
    setBusy(true);
    try {
      const existingCustomersResponse = await listCustomers({ limit: 1000 });
      const existingCustomers = Array.isArray(existingCustomersResponse.data)
        ? existingCustomersResponse.data
        : existingCustomersResponse.data?.data || existingCustomersResponse.data?.items || [];
      const nextFieldErrors = validateCustomerEntry(
        customerDetails,
        addressDetails,
        existingCustomers,
      );
      setFieldErrors(nextFieldErrors);
      if (Object.keys(nextFieldErrors).length) {
        return;
      }
      const customer = await createCustomer({
        fullName: customerDetails.fullName.trim(),
        mobile: customerDetails.mobile.trim(),
        alternateMobile: customerDetails.alternateMobile.trim(),
        email,
      });
      const address = await createAddress(customer.data._id, {
        label: addressDetails.label,
        apartmentName: addressDetails.apartmentName.trim(),
        doorNo: addressDetails.doorNo.trim(),
        street: addressDetails.street.trim(),
        area: addressDetails.area.trim(),
        landmark: addressDetails.landmark.trim() || undefined,
        city: addressDetails.city.trim(),
        district: addressDetails.district.trim() || null,
        state: addressDetails.state.trim(),
        pincode: addressDetails.pincode.trim(),
        isDefault: true,
      });
      onSaved(customer.data, address.data);
      setSavedCustomer(customer.data);
    } catch (requestError) {
      const responseData = requestError.response?.data;
      const responseErrors = responseData?.errors || requestError.errors || [];
      const fieldErrors = {};
      responseErrors.forEach((item) => {
        if (item?.field) fieldErrors[item.field] = item.message;
      });
      if (Object.keys(fieldErrors).length) setFieldErrors(fieldErrors);
      const details = (responseData?.errors || requestError.errors || [])
        .map((item) => item.message)
        .filter(Boolean)
        .join(" ");
      setFormError(
        details ||
          responseData?.message ||
          requestError.message ||
          "Unable to save customer details.",
      );
    }
    finally { setBusy(false); }
  };

  return (
    <>
    <Drawer
      anchor="right"
      open={open && !savedCustomer}
      onClose={close}
      slotProps={{
        paper: {
          sx: {
            width: { xs: "100%", sm: 680 },
            maxWidth: "100vw",
            bgcolor: "background.paper",
          },
        },
      }}
    >
      <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); save(); }} sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Box sx={{ px: { xs: 2, sm: 4 }, pt: 3, pb: 2.5, bgcolor: "background.paper" }}>
          <Stack direction="row" alignItems="center" justifyContent="flex-start" sx={{ position: "relative" }}>
            <Stack direction="row" spacing={1} alignItems="flex-start" justifyContent="flex-start">
              <PersonAddAlt1Outlined color="primary" />
              <Box>
                <Typography component="h2" variant="h4" sx={{ fontSize: "20px", color: "text.primary" }}>{CUSTOMERS.NEW}</Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5, fontSize: "16px" }}>
                  Add contact details and a default service address.
                </Typography>
              </Box>
              {formError ? (
                <Tooltip title={formError} arrow componentsProps={{ tooltip: { sx: { fontSize: "16px" } } }}>
                  <Box component="span" role="img" aria-label={`Save error: ${formError}`} tabIndex={0} sx={{ display: "inline-flex", cursor: "help" }}>
                    <ErrorOutline color="error" sx={{ fontSize: 18 }} />
                  </Box>
                </Tooltip>
              ) : null}
            </Stack>
            {!savedCustomer ? (
              <IconButton aria-label="Close customer form" onClick={close} disabled={busy} sx={{ position: "absolute", right: 0 }}>
                <Close />
              </IconButton>
            ) : null}
          </Stack>
        </Box>
        <Box sx={{ flex: 1, overflowY: "auto", px: { xs: 2, sm: 4 }, py: { xs: 2.5, sm: 3.5 }, bgcolor: "background.paper" }}>
          <CustomerEntryForm
            customerDetails={customerDetails}
            setCustomerDetails={setCustomerDetails}
            addressDetails={addressDetails}
            setAddressDetails={setAddressDetails}
            errors={fieldErrors}
            setErrors={setEntryErrors}
            addressTitle="Service location address"
            addressLabels={CUSTOMERS.ADDRESS_LABELS}
          />
        </Box>
        
        <Divider />
        <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ px: { xs: 2, sm: 4 }, py: 2, bgcolor: "background.paper" }}>
          {savedCustomer ? (
            <>
              <Button onClick={close} sx={{ fontSize: "16px" }}>{COMMON.CANCEL}</Button>
              {onCreateOrder ? (
                <Button variant="contained" onClick={() => onCreateOrder(savedCustomer)} sx={{ fontSize: "16px" }}>New order</Button>
              ) : null}
            </>
          ) : (
            <>
              <Button onClick={close} disabled={busy} sx={{ fontSize: "16px" }}>{COMMON.CANCEL}</Button>
              <Button type="submit" variant="contained" disabled={busy} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : null} sx={{ fontSize: "16px" }}>{busy ? "Saving…" : COMMON.SAVE}</Button>
            </>
          )}
        </Stack>
      </Box>
    </Drawer>
    <Dialog open={open && Boolean(savedCustomer)} onClose={close} maxWidth="xs" fullWidth>
      <DialogTitle>Customer saved successfully</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary">Would you like to continue with this customer?</Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={close}>Done</Button>
        {onCreateOrder ? <Button variant="contained" onClick={() => onCreateOrder(savedCustomer)}>Continue order</Button> : null}
      </DialogActions>
    </Dialog>
    <Dialog open={discardConfirmOpen} onClose={() => setDiscardConfirmOpen(false)} maxWidth="xs" fullWidth>
      <DialogTitle>Discard changes?</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary">Are you sure you want to discard unsaved changes?</Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={() => setDiscardConfirmOpen(false)}>Continue Editing</Button>
        <Button color="error" variant="contained" onClick={discard}>Discard</Button>
      </DialogActions>
    </Dialog>
    </>
  );
};

export default CustomerFormDialog;
