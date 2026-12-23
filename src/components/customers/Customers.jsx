/**
 * @file Customers.jsx
 * @description Customer list page with a customer and address management drawer.
 */
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Avatar from "@mui/material/Avatar";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import TablePagination from "@mui/material/TablePagination";
import MenuItem from "@mui/material/MenuItem";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";

import EditOutlined from "@mui/icons-material/EditOutlined";
import AddShoppingCartOutlined from "@mui/icons-material/AddShoppingCartOutlined";
import PersonAddAlt1Outlined from "@mui/icons-material/PersonAddAlt1Outlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import BlockOutlined from "@mui/icons-material/BlockOutlined";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";
import StarOutlined from "@mui/icons-material/StarOutlined";
import { Loader } from "../common/Loader.jsx";
import SaveOutlined from "@mui/icons-material/SaveOutlined";
import CloseOutlined from "@mui/icons-material/CloseOutlined";

import { COMMON, CONFIRM, CUSTOMERS } from "../../constants/Content.js";
import {
  createAddress,
  createCustomer,
  listAddresses,
  listCustomers,
  removeAddress,
  removeCustomer,
  setDefaultAddress,
  updateAddress,
  updateCustomer,
} from "../../services/api.js";
import { useApi } from "../../hooks/useApi.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePermission } from "../../hooks/usePermission.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { ROUTES } from "../../constants/routes.js";
import { formatTextField } from "../../utils/format.js";

import PageHeader from "../common/PageHeader.jsx";
import CustomerFormDialog, {
  locationSelectionFromOption,
  sanitizeDigits,
  sanitizeLetters,
  useLocationCatalog,
  validateAddressDetails,
  validateCustomerDetails,
} from "./CustomerFormDialog.jsx";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import EmptyState from "../common/EmptyState.jsx";

import {
  DesktopTable,
  ErrorBanner,
  FilterRow,
  MobileCard,
  MobileCardList,
  PageStack,
  TablePaper,
} from "../../theme/styles/common.styles.js";
import {
  DrawerPaper,
  FlagChipWrap,
  SideDrawer,
} from "../../theme/styles/feature.styles.js";

/* ─── helpers ───────────────────────────────────────────────────────────── */

/** Derive initials from a full name for the Avatar fallback. */
const initials = (name = "") =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const sentenceCase = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/^./, (character) => character.toUpperCase());

const clearFieldError = (setErrors, field, value, validate) => {
  setErrors((current) => {
    if (!current[field]) return current;
    const error = validate({ [field]: value })[field];
    if (error) return { ...current, [field]: error };
    const next = { ...current };
    delete next[field];
    return next;
  });
};

/** Format an ISO date string to a readable short date. */
const shortDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/** Retryable error strip. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

/* ─── main component ─────────────────────────────────────────────────────── */

export const Customers = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    canWrite: canWritePermission,
    canDelete: canDeletePermission,
    canRead,
    canCreate,
  } = usePermission();
  const canWrite = canWritePermission(PERMISSION_MODULE.CUSTOMERS);
  const canViewOrders = canRead(PERMISSION_MODULE.ORDERS);
  const canCreateOrder = canCreate(PERMISSION_MODULE.ORDERS);
  const orderNewRoute = location.pathname.startsWith("/admin/")
    ? ROUTES.ADMIN_ORDER_NEW
    : location.pathname.startsWith("/staff/")
      ? ROUTES.STAFF_ORDER_NEW
      : ROUTES.ORDER_NEW;
  const openNewOrder = (customer) =>
    navigate(orderNewRoute, {
      state: {
        customerId: customer._id,
        startStep: 1,
        returnTo: location.pathname,
      },
    });
  const canDelete = canDeletePermission(PERMISSION_MODULE.CUSTOMERS);
  const { notify } = useNotifier();
  const locationCatalog = useLocationCatalog();

  /* list state */
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [customerStatusFilter, setCustomerStatusFilter] = useState("active");
  const debounced = useDebounce(search);

  /* dialog state */
  const [isNewCustomerOpen, setIsNewCustomerOpen] = useState(false);
  const [removeRow, setRemoveRow] = useState(null);
  const [removeAddressRow, setRemoveAddressRow] = useState(null);

  /* address panel state */
  const [selected, setSelected] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [addressEditor, setAddressEditor] = useState(null);
  const [settingDefaultAddressId, setSettingDefaultAddressId] = useState(null);
  const [customerForm, setCustomerForm] = useState({});
  const [customerFormErrors, setCustomerFormErrors] = useState({});
  const [addressFormErrors, setAddressFormErrors] = useState({});
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [isSavingCustomer, setIsSavingCustomer] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [activatingCustomerId, setActivatingCustomerId] = useState(null);

  /* data */
  const {
    data,
    meta,
    isLoading,
    error,
    reload,
    setData: setCustomers,
  } = useApi(
    () =>
      listCustomers({
        page,
        limit,
        search: debounced,
        isActive: customerStatusFilter === "active",
      }),
    [page, limit, debounced, customerStatusFilter],
  );

  /* address panel helpers */
  const loadAddresses = async (customer, editCustomer = false) => {
    setSelected(customer);
    setCustomerForm({
      fullName: customer.fullName || "",
      mobile: customer.mobile || "",
      alternateMobile: customer.alternateMobile || "",
      email: customer.email || "",
    });
    setIsEditingCustomer(editCustomer);
    setAddressEditor(null);
    setCustomerFormErrors({});
    setAddressFormErrors({});
    try {
      const result = await listAddresses(customer._id);
      setAddresses(result.data || []);
    } catch (requestError) {
      notify({
        severity: "error",
        message: requestError.message || "Unable to load customer addresses.",
      });
      setAddresses([]);
    }
  };

  const handleCustomerSave = async () => {
    if (!selected || isSavingCustomer) return;
    setIsSavingCustomer(true);
    try {
      const existingCustomersResponse = await listCustomers({ limit: 1000 });
      const existingCustomers = (existingCustomersResponse.data || []).filter(
        (customer) => customer._id !== selected._id,
      );
      const errors = validateCustomerDetails(customerForm, existingCustomers);
      setCustomerFormErrors(errors);
      if (Object.keys(errors).length) return;

      const result = await updateCustomer(selected._id, customerForm);
      const updatedCustomer = { ...selected, ...(result.data || customerForm) };
      setSelected(updatedCustomer);
      setCustomers((current) =>
        Array.isArray(current)
          ? current.map((customer) =>
              customer._id === updatedCustomer._id
                ? { ...customer, ...updatedCustomer }
                : customer,
            )
          : current,
      );
      setIsEditingCustomer(false);
      notify({ severity: "success", message: COMMON.SUCCESS });
    } catch (requestError) {
      const responseData = requestError.response?.data;
      const responseErrors = responseData?.errors || requestError.errors || [];
      const fieldErrors = {};
      responseErrors.forEach((item) => {
        if (item?.field) fieldErrors[item.field] = item.message;
      });
      if (Object.keys(fieldErrors).length) setCustomerFormErrors(fieldErrors);
      notify({
        severity: "error",
        message:
          responseData?.message ||
          requestError.message ||
          "Unable to update customer.",
      });
    } finally {
      setIsSavingCustomer(false);
    }
  };

  const handleActivateCustomer = async (customer) => {
    if (activatingCustomerId) return;
    setActivatingCustomerId(customer._id);
    try {
      await updateCustomer(customer._id, { isActive: true });
      notify({ severity: "success", message: COMMON.ACTIVATED });
      reload();
    } catch (requestError) {
      notify({
        severity: "error",
        message: requestError.message || "Unable to activate customer.",
      });
    } finally {
      setActivatingCustomerId(null);
    }
  };

  /* save address */
  const handleAddressSave = async () => {
    if (!selected || !addressEditor || isSavingAddress) return;
    const errors = validateAddressDetails(addressEditor);
    setAddressFormErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSavingAddress(true);
    try {
      const { _id } = addressEditor;
      const body = Object.fromEntries(
        CUSTOMERS.ADDRESS_FIELDS.map((field) => [
          field.name,
          addressEditor[field.name] || "",
        ]),
      );
      const result = _id
        ? await updateAddress(_id, body)
        : await createAddress(selected._id, body);
      const savedAddress = result.data;
      setAddresses((current) =>
        _id
          ? current.map((address) =>
              address._id === savedAddress._id ? savedAddress : address,
            )
          : [savedAddress, ...current],
      );
      setAddressEditor(null);
      setAddressFormErrors({});
      notify({ severity: "success", message: COMMON.SUCCESS });
    } catch (requestError) {
      if (!requestError.response || requestError.response.status < 400) {
        notify({
          severity: "error",
          message: requestError.message || "Unable to save address.",
        });
      }
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (address) => {
    if (settingDefaultAddressId) return;
    const customer = selected;
    setSettingDefaultAddressId(address._id);
    try {
      const result = await setDefaultAddress(address._id);
      const defaultAddress = result.data;
      const updatedAddresses = addresses
        .filter((item) => item.isActive !== false)
        .map((item) => ({
          ...item,
          isDefault: item._id === defaultAddress._id,
        }));
      if (selected?._id === customer?._id) setAddresses(updatedAddresses);
      const city = defaultAddress.city || defaultAddress.area || "";
      setSelected((current) =>
        current?._id === customer?._id ? { ...current, city } : current,
      );
      setCustomers((current) =>
        Array.isArray(current)
          ? current.map((item) =>
              item._id === customer?._id ? { ...item, city } : item,
            )
          : current,
      );
      notify({ severity: "success", message: "Default address updated." });
    } catch (requestError) {
      if (!requestError.response || requestError.response.status < 400) {
        notify({
          severity: "error",
          message:
            requestError.message || "Unable to update the default address.",
        });
      }
    } finally {
      setSettingDefaultAddressId(null);
    }
  };

  const rows = data || [];
  const totalCount = meta?.total ?? 0;
  const renderAddressEditor = (isNewAddress = false) => (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        handleAddressSave();
      }}
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
        gap: 1.5,
      }}
    >
      <Typography
        variant="subtitle1"
        fontWeight={700}
        sx={{ gridColumn: { xs: "auto", sm: "1 / -1" } }}
      >
        {isNewAddress ? CUSTOMERS.ADD_ADDRESS : "Edit address"}
      </Typography>
      {CUSTOMERS.ADDRESS_FIELDS.map((field) => {
        const fieldError = addressFormErrors[field.name];
        const commonProps = {
          key: field.name,
          label: field.label,
          required: field.required,
          error: Boolean(fieldError),
          helperText: fieldError,
          disabled: isSavingAddress,
        };

        if (field.name === "city") {
          return (
            <Autocomplete
              key={field.name}
              freeSolo
              options={locationCatalog.cities}
              loading={locationCatalog.loading}
              noOptionsText={
                locationCatalog.error
                  ? "Unable to load operating locations"
                  : locationCatalog.loading
                    ? "Loading cities..."
                    : "No matching cities"
              }
              inputValue={addressEditor.city || ""}
              onInputChange={(_event, value, reason) => {
                if (reason !== "input" && reason !== "clear") return;
                const formattedValue = sanitizeLetters(value);
                setAddressEditor((current) => ({
                  ...current,
                  city: formattedValue,
                }));
                clearFieldError(
                  setAddressFormErrors,
                  "city",
                  formattedValue,
                  validateAddressDetails,
                );
              }}
              onChange={(_event, selected) => {
                if (!selected) {
                  setAddressEditor((current) => ({ ...current, city: "" }));
                  return;
                }
                const location = locationSelectionFromOption(selected);
                setAddressEditor((current) => ({
                  ...current,
                  city: location.city,
                  district: location.district || current.district,
                  state: location.state || current.state,
                  pincode: location.pincode || current.pincode,
                }));
                setAddressFormErrors((current) => {
                  const next = { ...current };
                  delete next.city;
                  if (location.district) delete next.district;
                  if (location.state) delete next.state;
                  if (location.pincode) delete next.pincode;
                  return next;
                });
              }}
              getOptionLabel={(option) =>
                typeof option === "string" ? option : option.cityName || ""
              }
              isOptionEqualToValue={(option, value) =>
                String(option._id || option) ===
                String(value._id || value)
              }
              renderOption={(optionProps, option) => (
                <Box component="li" {...optionProps} key={option._id}>
                  <Typography variant="body2" fontWeight={600}>
                    {option.cityName}
                  </Typography>
                </Box>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  {...commonProps}
                  inputProps={{
                    ...params.inputProps,
                    "aria-label": field.label,
                  }}
                />
              )}
            />
          );
        }

        const isLocationField =
          field.name === "state" || field.name === "district";
        const isLocationReadOnly =
          isLocationField && Boolean(addressEditor.city);
        const isPincodeReadOnly =
          field.name === "pincode" &&
          Boolean(addressEditor.city && addressEditor.pincode);
        return (
          <TextField
            {...commonProps}
            select={field.name === "label" || (isLocationField && !isLocationReadOnly)}
            disabled={isSavingAddress || isLocationReadOnly || isPincodeReadOnly}
            value={addressEditor[field.name] || ""}
            sx={
              field.name === "label"
                ? { "& .MuiSelect-select": { fontSize: "0.875rem" } }
                : undefined
            }
            inputProps={
              field.name === "pincode"
                ? { maxLength: 6, inputMode: "numeric", pattern: "[0-9]{6}" }
                : undefined
            }
            onChange={(event) => {
              const value =
                field.name === "pincode"
                  ? sanitizeDigits(event.target.value, 6)
                  : event.target.value;
              const formattedValue = formatTextField(field.name, value);
              setAddressEditor((current) => ({
                ...current,
                [field.name]: formattedValue,
                ...(field.name === "state" ? { district: "" } : {}),
              }));
              clearFieldError(
                setAddressFormErrors,
                field.name,
                formattedValue,
                validateAddressDetails,
              );
              if (field.name === "state") {
                setAddressFormErrors((current) => {
                  const next = { ...current };
                  delete next.district;
                  return next;
                });
              }
            }}
          >
            {field.name === "label"
              ? [
                  ...CUSTOMERS.ADDRESS_LABELS,
                  ...(addressEditor.label &&
                  !CUSTOMERS.ADDRESS_LABELS.includes(addressEditor.label)
                    ? [addressEditor.label]
                    : []),
                ].map((label) => (
                  <MenuItem
                    key={label}
                    value={label}
                    sx={{ fontSize: "0.875rem" }}
                  >
                    {sentenceCase(label)}
                  </MenuItem>
                ))
              : field.name === "state"
                ? locationCatalog.states.map((state) => (
                    <MenuItem
                      key={state._id}
                      value={state.stateName}
                      sx={{ fontSize: "0.875rem" }}
                    >
                      {state.stateName}
                    </MenuItem>
                  ))
                : field.name === "district"
                  ? locationCatalog.districts
                      .filter(
                        (district) =>
                          district.stateName === addressEditor.state,
                      )
                      .map((district) => (
                        <MenuItem
                          key={district._id}
                          value={district.districtName}
                          sx={{ fontSize: "0.875rem" }}
                        >
                          {district.districtName}
                        </MenuItem>
                      ))
                  : null}
          </TextField>
        );
      })}
      <FilterRow sx={{ gridColumn: { xs: "auto", sm: "1 / -1" } }}>
        <Button
          type="submit"
          size="small"
          variant="contained"
          startIcon={<SaveOutlined />}
          disabled={isSavingAddress}
        >
          {isSavingAddress ? "Saving…" : COMMON.SAVE}
        </Button>
        <Button
          type="button"
          size="small"
          startIcon={<CloseOutlined />}
          disabled={isSavingAddress}
          onClick={() => {
            setAddressEditor(null);
            setAddressFormErrors({});
          }}
        >
          {COMMON.CANCEL}
        </Button>
      </FilterRow>
    </Box>
  );

  return (
    <PageStack>
      {/* ── Page header ── */}
      <PageHeader
        title={CUSTOMERS.TITLE}
        actions={canWrite ? (
            <Button
              variant="contained"
              startIcon={<PersonAddAlt1Outlined />}
              onClick={() => setIsNewCustomerOpen(true)}
            >
              New Customer
            </Button>
          ) : null}
      />

      {/* ── Phone-first search and customer status filter ── */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        alignItems={{ xs: "stretch", sm: "center" }}
      >
        <TextField
          fullWidth
          placeholder="Search by name, phone, or email…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlined sx={{ color: "text.secondary" }} />
                </InputAdornment>
              ),
            },
          }}
          sx={{
            flex: 1,
            minWidth: 0,
            "& .MuiOutlinedInput-root": {
              borderRadius: 2,
              bgcolor: "background.paper",
            },
          }}
        />
        <FormControlLabel
          label="Show inactive"
          control={
            <Switch
              size="small"
              checked={customerStatusFilter === "inactive"}
              inputProps={{ "aria-label": "Show inactive customers" }}
              onChange={(_, showInactive) => {
                setCustomerStatusFilter(showInactive ? "inactive" : "active");
                setPage(1);
              }}
            />
          }
          sx={{
            m: 0,
            px: 1.5,
            minHeight: 44,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "background.paper",
            whiteSpace: "nowrap",
            "& .MuiFormControlLabel-label": {
              color: "text.primary",
              fontSize: "0.875rem",
              fontWeight: 500,
            },
          }}
        />
      </Stack>

      {/* ── Error / Loading / Empty ── */}
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}
      {!isLoading && rows.length === 0 ? (
        <EmptyState
          message={
            customerStatusFilter === "inactive"
              ? "No inactive customers."
              : CUSTOMERS.EMPTY
          }
        />
      ) : null}

      {/* ── Desktop table ── */}
      {isLoading || rows.length > 0 ? (
        <TablePaper elevation={0}>
          <DesktopTable>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>City / Area</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Joined</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Loader fullScreen={false} minHeight={160} />
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow
                      key={row._id}
                      hover
                      onClick={() => loadAddresses(row)}
                      sx={{ cursor: "pointer" }}
                    >
                      {/* Avatar + Name */}
                      <TableCell>
                        <Stack
                          direction="row"
                          spacing={1.5}
                          alignItems="center"
                        >
                          <Avatar
                            sx={{
                              width: 36,
                              height: 36,
                              fontSize: "0.8rem",
                              fontWeight: 700,
                              bgcolor: "primary.light",
                              color: "primary.contrastText",
                            }}
                          >
                            {initials(row.fullName)}
                          </Avatar>
                          <Box>
                            <Typography
                              variant="body2"
                              fontWeight={600}
                              sx={{ lineHeight: 1.3 }}
                            >
                              {row.fullName}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      {/* Phone */}
                      <TableCell>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          color="primary.main"
                          sx={{ fontFamily: "monospace", letterSpacing: 0.5 }}
                        >
                          {row.mobile}
                        </Typography>
                        {row.alternateMobile ? (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ fontFamily: "monospace" }}
                          >
                            {row.alternateMobile}
                          </Typography>
                        ) : null}
                      </TableCell>

                      {/* Email */}
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {row.email || "—"}
                        </Typography>
                      </TableCell>

                      {/* City / Area */}
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {row.city || "—"}
                        </Typography>
                      </TableCell>

                      {/* Created Date */}
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {shortDate(row.createdAt)}
                        </Typography>
                      </TableCell>

                      {/* Actions */}
                      <TableCell
                        align="right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Stack
                          direction="row"
                          spacing={0.75}
                          justifyContent="flex-end"
                          alignItems="center"
                        >
                          {canWrite ? (
                            <Tooltip title={COMMON.EDIT}>
                              <IconButton
                                size="small"
                                onClick={() => loadAddresses(row, true)}
                              >
                                <EditOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : null}
                          {canCreateOrder ? (
                            <Tooltip title="Create order">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => openNewOrder(row)}
                              >
                                <AddShoppingCartOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : null}
                          {row.isActive === false && canWrite ? (
                            <Tooltip title={COMMON.ACTIVATE}>
                              <span>
                                <IconButton
                                  size="small"
                                  color="success"
                                  disabled={activatingCustomerId === row._id}
                                  aria-label={COMMON.ACTIVATE}
                                  onClick={() => handleActivateCustomer(row)}
                                >
                                  <CheckCircleOutline fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          ) : null}
                          {row.isActive !== false && canDelete ? (
                            <Tooltip title={COMMON.DELETE}>
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => setRemoveRow(row)}
                              >
                                <BlockOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : null}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </DesktopTable>

          {/* Pagination */}
          {meta ? (
            <TablePagination
              component="div"
              count={totalCount}
              page={page - 1}
              rowsPerPage={limit}
              rowsPerPageOptions={[10, 20, 50]}
              onPageChange={(_, next) => setPage(next + 1)}
              onRowsPerPageChange={(e) => {
                setLimit(parseInt(e.target.value, 10));
                setPage(1);
              }}
            />
          ) : null}
        </TablePaper>
      ) : null}

      {/* ── Mobile card list ── */}
      {isLoading || rows.length > 0 ? (
        <MobileCardList>
          {isLoading ? (
            <Loader fullScreen={false} />
          ) : (
            rows.map((row) => (
              <MobileCard
                key={row._id}
                elevation={0}
                onClick={() => loadAddresses(row)}
                sx={{ cursor: "pointer" }}
              >
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  <Avatar
                    sx={{
                      width: 40,
                      height: 40,
                      bgcolor: "primary.light",
                      color: "primary.contrastText",
                      fontWeight: 700,
                      fontSize: "0.85rem",
                      flexShrink: 0,
                    }}
                  >
                    {initials(row.fullName)}
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={600}>
                      {row.fullName}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="primary.main"
                      fontWeight={600}
                      sx={{ fontFamily: "monospace" }}
                    >
                      {row.mobile}
                    </Typography>
                    {row.email ? (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                      >
                        {row.email}
                      </Typography>
                    ) : null}
                    {row.city ? (
                      <Typography variant="caption" color="text.secondary">
                        {row.city}
                      </Typography>
                    ) : null}
                  </Box>
                </Stack>
                <Stack
                  direction="row"
                  spacing={1}
                  mt={1}
                  onClick={(e) => e.stopPropagation()}
                >
                  {canWrite ? (
                    <Button
                      size="small"
                      startIcon={<EditOutlined />}
                      onClick={() => loadAddresses(row, true)}
                    >
                      {COMMON.EDIT}
                    </Button>
                  ) : null}
                  {canViewOrders ? (
                    <Button
                      size="small"
                      color="primary"
                      startIcon={<ReceiptLongOutlined />}
                      onClick={() =>
                        navigate(
                          `/orders?customerId=${encodeURIComponent(row._id)}`,
                        )
                      }
                    >
                      Orders
                    </Button>
                  ) : null}
                  {canCreateOrder ? (
                    <Button
                      size="small"
                      color="primary"
                      startIcon={<AddShoppingCartOutlined />}
                      onClick={() => openNewOrder(row)}
                    >
                      Create order
                    </Button>
                  ) : null}
                  {row.isActive === false && canWrite ? (
                    <Button
                      size="small"
                      color="success"
                      disabled={activatingCustomerId === row._id}
                      startIcon={<CheckCircleOutline />}
                      onClick={() => handleActivateCustomer(row)}
                    >
                      {COMMON.ACTIVATE}
                    </Button>
                  ) : null}
                  {row.isActive !== false && canDelete ? (
                    <Button
                      size="small"
                      color="error"
                      startIcon={<BlockOutlined />}
                      onClick={() => setRemoveRow(row)}
                    >
                      {COMMON.DELETE}
                    </Button>
                  ) : null}
                </Stack>
              </MobileCard>
            ))
          )}
          {meta ? (
            <TablePagination
              component="div"
              count={totalCount}
              page={page - 1}
              rowsPerPage={limit}
              rowsPerPageOptions={[10, 20, 50]}
              onPageChange={(_, next) => setPage(next + 1)}
              onRowsPerPageChange={(e) => {
                setLimit(parseInt(e.target.value, 10));
                setPage(1);
              }}
            />
          ) : null}
        </MobileCardList>
      ) : null}

      {/* ── New customer dialog (rich CustomerFormDialog) ── */}
      <CustomerFormDialog
        open={isNewCustomerOpen}
        onClose={() => setIsNewCustomerOpen(false)}
        onCreateOrder={
          canCreateOrder
            ? (customer) => {
                setIsNewCustomerOpen(false);
                openNewOrder(customer);
              }
            : null
        }
        onSaved={() => {
          notify({ severity: "success", message: COMMON.SUCCESS });
          reload();
        }}
      />

      {/* ── Confirm deactivation ── */}
      <ConfirmDialog
        open={Boolean(removeRow)}
        title={CONFIRM.DELETE_TITLE}
        body={CONFIRM.DELETE_BODY}
        onClose={() => setRemoveRow(null)}
        onConfirm={async () => {
          await removeCustomer(removeRow._id);
          notify({ severity: "success", message: COMMON.DELETED });
          setRemoveRow(null);
          reload();
        }}
      />

      {/* ── Address side panel ── */}
      <ConfirmDialog
        open={Boolean(removeAddressRow)}
        title="Deactivate this address?"
        body="This address will be deactivated and removed from the customer’s active addresses."
        onClose={() => setRemoveAddressRow(null)}
        onConfirm={async () => {
          await removeAddress(removeAddressRow._id);
          notify({ severity: "success", message: "Address deactivated successfully." });
          setRemoveAddressRow(null);
          loadAddresses(selected);
        }}
      />
      <SideDrawer
        anchor="right"
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <DrawerPaper
            sx={{
              width: { xs: "100vw", sm: 560 },
              maxWidth: "100vw",
              minHeight: "100dvh",
              boxSizing: "border-box",
              overflowY: "auto",
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
            >
              <Typography variant="h2">
                Customer Details
              </Typography>
              <IconButton
                aria-label="Close customer details"
                onClick={() => setSelected(null)}
              >
                <CloseOutlined />
              </IconButton>
            </Stack>

            <Divider />

            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={2}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <PersonOutlined color="primary" fontSize="small" />
                <Typography variant="h4">Contact Information</Typography>
              </Stack>
              {canWrite && !isEditingCustomer ? (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<EditOutlined />}
                  onClick={() => {
                    setCustomerFormErrors({});
                    setIsEditingCustomer(true);
                  }}
                >
                  {COMMON.EDIT}
                </Button>
              ) : null}
            </Stack>

            {isEditingCustomer ? (
              <Box
                sx={{
                  p: { xs: 1.5, sm: 2 },
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                  bgcolor: "action.hover",
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 1.5,
                }}
              >
                {CUSTOMERS.FIELDS.filter((field) => field.name !== "notes").map(
                  (field) => (
                    <TextField
                      key={field.name}
                      label={field.label}
                      value={customerForm[field.name] || ""}
                      disabled={!canWrite || isSavingCustomer}
                      required={field.required}
                      type={field.name === "email" ? "email" : "text"}
                      inputProps={
                        field.name === "mobile" ||
                        field.name === "alternateMobile"
                          ? {
                              maxLength: 10,
                              inputMode: "numeric",
                              pattern: "[6-9][0-9]{9}",
                            }
                          : field.name === "email"
                            ? { maxLength: 254, autoComplete: "email" }
                            : undefined
                      }
                      error={Boolean(customerFormErrors[field.name])}
                      helperText={customerFormErrors[field.name]}
                      onChange={(event) => {
                        const value =
                          field.name === "mobile" ||
                          field.name === "alternateMobile"
                            ? sanitizeDigits(event.target.value, 10)
                            : field.name === "fullName"
                              ? sanitizeLetters(event.target.value)
                              : event.target.value;
                        const formattedValue = formatTextField(field.name, value);
                        setCustomerForm((current) => ({
                          ...current,
                          [field.name]: formattedValue,
                        }));
                        clearFieldError(
                          setCustomerFormErrors,
                          field.name,
                          formattedValue,
                          validateCustomerDetails,
                        );
                      }}
                    />
                  ),
                )}

                {canWrite ? (
                  <FilterRow
                    sx={{
                      gridColumn: { xs: "auto", sm: "1 / -1" },
                      mt: 0.5,
                      justifyContent: "flex-end",
                    }}
                  >
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<SaveOutlined />}
                      disabled={isSavingCustomer}
                      onClick={handleCustomerSave}
                    >
                      {isSavingCustomer ? "Saving…" : COMMON.SAVE}
                    </Button>
                    <Button
                      size="small"
                      variant="text"
                      startIcon={<CloseOutlined />}
                      disabled={isSavingCustomer}
                      onClick={() => {
                        setCustomerForm({
                          fullName: selected.fullName || "",
                          mobile: selected.mobile || "",
                          alternateMobile: selected.alternateMobile || "",
                          email: selected.email || "",
                        });
                        setCustomerFormErrors({});
                        setIsEditingCustomer(false);
                      }}
                    >
                      {COMMON.CANCEL}
                    </Button>
                  </FilterRow>
                ) : null}
              </Box>
            ) : (
              <Box
                sx={{
                  p: { xs: 1.5, sm: 2 },
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                  bgcolor: "action.hover",
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  columnGap: 3,
                  rowGap: 2,
                }}
              >
                {[
                  { name: "fullName", label: "Full name" },
                  { name: "mobile", label: "Mobile" },
                  { name: "alternateMobile", label: "Alternate mobile" },
                  { name: "email", label: "Email" },
                ].map((field) => (
                  <Box
                    key={field.name}
                    sx={{
                      minWidth: 0,
                    }}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mb: 0.5, fontWeight: 600 }}
                    >
                      {field.label}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.primary"
                      sx={{
                        fontWeight: 500,
                        lineHeight: 1.6,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {selected[field.name] || "—"}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}

            <Divider />

            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <LocationOnOutlined color="primary" fontSize="small" />
                <Typography variant="h4">Address Management</Typography>
              </Stack>
              {canWrite && !addressEditor ? (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setAddressFormErrors({});
                    setAddressEditor({
                      label: "HOME",
                      apartmentName: "",
                      landmark: "",
                      doorNo: "",
                      street: "",
                      area: "",
                      city: "",
                      district: "",
                      state: "",
                      pincode: "",
                    });
                  }}
                >
                  {CUSTOMERS.ADD_ADDRESS}
                </Button>
              ) : null}
            </Stack>

            {addressEditor && !addressEditor._id ? (
              <Box
                sx={{
                  p: 2,
                  border: "1px solid",
                  borderColor: "primary.main",
                  borderRadius: 2,
                  bgcolor: "action.hover",
                }}
              >
                {renderAddressEditor(true)}
              </Box>
            ) : null}

            {addresses.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No addresses saved yet.
              </Typography>
            ) : null}

            {addresses.map((address) => (
              <Box
                key={address._id}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: address.isDefault ? "primary.light" : "divider",
                  bgcolor: address.isDefault
                    ? "primary.50"
                    : "background.paper",
                }}
              >
                {addressEditor?._id === address._id ? (
                  renderAddressEditor()
                ) : (
                  <>
                    <FlagChipWrap sx={{ mb: 0.5 }}>
                      <Typography variant="body2" fontWeight={600}>
                        {sentenceCase(address.label)}
                      </Typography>
                      {address.isDefault ? (
                        <Chip
                          icon={
                            <StarOutlined
                              sx={{ fontSize: "0.7rem !important" }}
                            />
                          }
                          size="small"
                          label={CUSTOMERS.DEFAULT}
                          color="primary"
                          sx={{ height: 20, fontSize: "0.65rem" }}
                        />
                      ) : null}
                    </FlagChipWrap>
                    <Typography variant="body2" color="text.secondary">
                      {[
                        address.doorNo,
                        address.street,
                        address.area,
                        address.city,
                        address.district,
                        address.state,
                        address.pincode,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </Typography>
                    {address.landmark ? (
                      <Typography variant="caption" color="text.secondary">
                        Landmark: {address.landmark}
                      </Typography>
                    ) : null}
                    <FilterRow sx={{ mt: 1, justifyContent: "flex-end" }}>
                      {canWrite ? (
                        <Button
                          size="small"
                          startIcon={<EditOutlined />}
                          disabled={Boolean(addressEditor)}
                          onClick={() => {
                            setAddressFormErrors({});
                            setAddressEditor({ ...address });
                          }}
                        >
                          {COMMON.EDIT}
                        </Button>
                      ) : null}
                      {canWrite && !address.isDefault ? (
                        <Button
                          size="small"
                          disabled={
                            Boolean(settingDefaultAddressId) ||
                            Boolean(addressEditor)
                          }
                          onClick={() => handleSetDefaultAddress(address)}
                        >
                          {CUSTOMERS.SET_DEFAULT}
                        </Button>
                      ) : null}
                      {canDelete ? (
                        <Button
                          size="small"
                          color="error"
                          disabled={Boolean(addressEditor)}
                          onClick={() => setRemoveAddressRow(address)}
                        >
                          {COMMON.DELETE}
                        </Button>
                      ) : null}
                    </FilterRow>
                  </>
                )}
              </Box>
            ))}
          </DrawerPaper>
        ) : null}
      </SideDrawer>
    </PageStack>
  );
};

export default Customers;
