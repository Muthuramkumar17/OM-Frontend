/**
 * @file Masters.jsx
 * @description Config-driven CRUD renderer for catalog and configuration resources.
 */
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { masterPath } from "../../constants/routes.js";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Alert from "@mui/material/Alert";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";
import Block from "@mui/icons-material/Block";
import EditOutlined from "@mui/icons-material/EditOutlined";
import ListAltOutlined from "@mui/icons-material/ListAltOutlined";
import { COMMON, CONFIRM, MASTER_CONFIG } from "../../constants/Content.js";
import {
  listMaster,
  createMaster,
  updateMaster,
  removeMaster,
  setMasterActive,
  listStateOptions,
} from "../../services/api.js";
import { useApi } from "../../hooks/useApi.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePermission } from "../../hooks/usePermission.js";
import { getMasterPermissionModule, PERMISSION_MODULE } from "../../constants/permissions.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import PageHeader from "../common/PageHeader.jsx";
import DataTable from "../common/DataTable.jsx";
import FormDialog from "../common/FormDialog.jsx";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import ProductPricingDialog from "./ProductPricingDialog.jsx";
import EmptyState from "../common/EmptyState.jsx";
import { ErrorBanner, FilterRow, GrowBox, PageStack } from "../../theme/styles/common.styles.js";
import { getByPath, toOptions } from "../../utils/format.js";

/** Renders a retryable API error. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message || "Request failed."}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

const searchableText = (value) => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(searchableText).join(" ");
  if (typeof value === "object") {
    return [String(value), ...Object.values(value).map(searchableText)].join(" ");
  }
  return String(value);
};

/** Renders the selected master using its Content.js configuration. */
const Masters = ({ resourceKeyProp }) => {
  const { resourceKey: paramResourceKey } = useParams();
  const resourceKey = resourceKeyProp || paramResourceKey;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedAttributeId = searchParams.get("attributeId");
  const config = MASTER_CONFIG[resourceKey];
  const { canWrite: canWritePermission, canDelete: canDeletePermission, canCreate, canUpdate } = usePermission();
  const permissionModule = resourceKey === "durations"
    ? PERMISSION_MODULE.PRODUCT_VARIANTS
    : getMasterPermissionModule(resourceKey);
  const canWrite = canWritePermission(permissionModule);
  const canCreateResource = canCreate(permissionModule);
  const canUpdateResource = canUpdate(permissionModule);
  const canDelete = canDeletePermission(permissionModule);
  const { notify } = useNotifier();
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [productIdFilter, setProductIdFilter] = useState("");
  const [editor, setEditor] = useState(null);
  const [removeRow, setRemoveRow] = useState(null);
  const [attributeId, setAttributeId] = useState("");
  const [attributeResourceKey, setAttributeResourceKey] = useState(null);
  const [attributeError, setAttributeError] = useState("");
  const [isLoadingAttribute, setIsLoadingAttribute] = useState(false);
  const debouncedSearch = useDebounce(search);
  const resolvedAttributeId = attributeResourceKey === resourceKey ? attributeId : "";
  const {
    data: productOptions,
    isLoading: isLoadingProductOptions,
    error: productOptionsError,
    reload: reloadProductOptions,
  } = useApi(
    () => ["pricing", "durations"].includes(resourceKey)
      ? listMaster("products", { limit: 1000, includeInactive: showInactive })
      : Promise.resolve({ data: [] }),
    [resourceKey, showInactive]
  );
  const {
    data: locationOptions,
    isLoading: isLoadingLocationOptions,
    error: locationOptionsError,
    reload: reloadLocationOptions,
  } = useApi(
    () =>
      resourceKey === "states"
        ? listStateOptions()
        : Promise.resolve({ data: null }),
    [resourceKey],
  );

  useEffect(() => {
    let cancelled = false;
    setPage(1);
    setShowInactive(false);
    setSearch("");
    setProductIdFilter("");
    setAttributeId("");
    setAttributeResourceKey(config?.attributeName ? resourceKey : null);
    setAttributeError("");
    if (!config?.attributeName) {
      setIsLoadingAttribute(false);
      return () => { cancelled = true; };
    }

    setIsLoadingAttribute(true);
    listMaster("product-attributes", { limit: 100 })
      .then((result) => {
        const attribute = (result.data || []).find(
          (row) => row.attributeName?.trim().toLowerCase() === config.attributeName.toLowerCase()
        );
        if (!attribute) throw new Error(`The ${config.attributeName} component is not configured.`);
        if (!cancelled) setAttributeId(attribute._id);
      })
      .catch((error) => {
        if (!cancelled) setAttributeError(error.message || "Unable to load the product component.");
      })
      .finally(() => {
        if (!cancelled) setIsLoadingAttribute(false);
      });
    return () => { cancelled = true; };
  }, [config, resourceKey]);

  useEffect(() => {
    setPage(1);
  }, [selectedAttributeId]);

  const { data, isLoading, error, reload } = useApi(
    () => (config && (!config.attributeName || resolvedAttributeId) ? listMaster(config.endpoint, {
      limit: 1000,
      includeInactive: showInactive,
      attributeId: config.attributeName
        ? resolvedAttributeId
        : resourceKey === "product-attribute-values" ? selectedAttributeId : undefined,
    }) : Promise.resolve({ data: [] })),
    [config, showInactive, resourceKey, selectedAttributeId, resolvedAttributeId]
  );

  if (!config) return <EmptyState message="This configuration resource does not exist." />;

  const searchTerm = debouncedSearch.trim().toLowerCase();
  let tableRows = [...(data || [])];
  if (config.search && searchTerm) {
    const searchFields = config.searchFields || config.columns.map((column) => column.key);
    tableRows = tableRows.filter((row) =>
      searchFields.some((field) =>
        searchableText(getByPath(row, field)).toLowerCase().includes(searchTerm)
      )
    );
  }
  if (["pricing", "durations"].includes(resourceKey)) {
    tableRows = tableRows.filter((row) => {
      const product = resourceKey === "pricing"
        ? row.productVariantId?.productId
        : row.productId;
      const rowProductId = String(product?._id || product || "");
      const matchesProduct = !productIdFilter || rowProductId === productIdFilter;
      return matchesProduct;
    });
  }
  if (config.sortByDisplayOrder) {
    tableRows.sort((left, right) =>
      Number(left.displayOrder || 0) - Number(right.displayOrder || 0) ||
      String(left.value || left.attributeName || "").localeCompare(
        String(right.value || right.attributeName || ""),
        undefined,
        { numeric: true }
      )
    );
  }
  const pageCount = Math.max(1, Math.ceil(tableRows.length / limit));
  const visiblePage = Math.min(page, pageCount);
  const tableMeta = { page: visiblePage, limit, total: tableRows.length };
  const visibleRows = tableRows.slice((visiblePage - 1) * limit, visiblePage * limit);
  const tableColumns = [
    { key: "serialNumber", label: COMMON.SERIAL_NUMBER, serial: true, width: 80 },
    ...config.columns.filter((column) => column.key !== "displayOrder"),
  ];

  const handleSave = async (body) => {
    const hasAutoSequence = config.fields.some(
      (field) => field.name === "displayOrder" && field.autoSequence,
    );
    const nextDisplayOrder = hasAutoSequence
      ? Math.max(
          0,
          ...tableRows.map((row) => Number(row.displayOrder || 0)),
        ) + 1
      : null;
    const payload = {
      ...(config.attributeName
        ? { ...body, attributeId: resolvedAttributeId }
        : body),
      ...(!editor?._id && hasAutoSequence
        ? { displayOrder: nextDisplayOrder }
        : {}),
    };
    if (editor?._id) await updateMaster(config.endpoint, editor._id, payload);
    else await createMaster(config.endpoint, payload);
    notify({ severity: "success", message: COMMON.SUCCESS });
    setEditor(null);
    reload();
  };

  const handleActivate = async (row) => {
    try {
      await setMasterActive(config.endpoint, row._id, true);
      notify({ severity: "success", message: COMMON.ACTIVATED });
      reload();
    } catch (error) {
      notify({ severity: "error", message: error.message || "Unable to activate this record." });
    }
  };

  return (
    <PageStack>
      <PageHeader
        title={config.title}
        subtitle={config.attributeName
          ? `Manage ${config.attributeName} values used by product variants.`
          : resourceKey === "product-attributes"
            ? "Select a component row to manage values such as Grade 304 or 202."
          : `Manage ${config.title.toLowerCase()} in one place.`}
        actions={(
          <>
            {resourceKey === "product-attribute-values" ? (
              <Button onClick={() => navigate(masterPath("product-attributes"))}>
                Back to Components
              </Button>
            ) : null}
            {resourceKey !== "durations" && canCreateResource && !isLoadingAttribute && !attributeError && (!config.attributeName || resolvedAttributeId) ? (
              <Button
                variant="contained"
                onClick={() => setEditor(
                  config.attributeName
                    ? { attributeId: resolvedAttributeId }
                    : resourceKey === "product-attribute-values" && selectedAttributeId
                    ? { attributeId: selectedAttributeId }
                    : {}
                )}
              >
                {COMMON.CREATE}
              </Button>
            ) : null}
          </>
        )}
      />
      <FilterRow>
        {config.search ? (
          <GrowBox>
            <TextField
              size="small"
              label={resourceKey === "pricing" ? "Search product or attributes" : COMMON.SEARCH}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </GrowBox>
        ) : null}
        {["pricing", "durations"].includes(resourceKey) ? (
          <TextField
            select
            size="small"
            label="Product"
            value={productIdFilter}
            sx={{ flex: "1 1 190px", minWidth: 180 }}
            onChange={(event) => {
              setProductIdFilter(event.target.value);
              setPage(1);
            }}
            disabled={isLoadingProductOptions}
          >
            <MenuItem value="">All products</MenuItem>
            {(productOptions || []).map((product) => (
              <MenuItem key={product._id} value={product._id}>
                {product.productName}
              </MenuItem>
            ))}
          </TextField>
        ) : null}
        <FormControlLabel
          control={
            <Switch
              checked={showInactive}
              onChange={(event) => {
                const nextShowInactive = event.target.checked;
                if (import.meta.env.DEV && resourceKey === "pricing") {
                  console.debug("[pricing] toggle", { showInactive: nextShowInactive, includeInactive: nextShowInactive });
                }
                setShowInactive(nextShowInactive);
                setPage(1);
              }}
            />
          }
          label={COMMON.SHOW_INACTIVE}
        />
      </FilterRow>
      {attributeError ? <Alert severity="error">{attributeError}</Alert> : null}
      {["pricing", "durations"].includes(resourceKey) && productOptionsError ? (
        <ErrorPanel error={productOptionsError} onRetry={reloadProductOptions} />
      ) : null}
      {resourceKey === "states" && locationOptionsError ? (
        <ErrorPanel
          error={locationOptionsError}
          onRetry={reloadLocationOptions}
        />
      ) : null}
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}
      {!isLoading && !isLoadingAttribute && !error && !attributeError && !tableRows.length ? <EmptyState message={COMMON.EMPTY} /> : null}
      {(isLoading || isLoadingAttribute || (["pricing", "durations"].includes(resourceKey) && isLoadingProductOptions) || tableRows.length > 0) ? (
        <DataTable
          columns={tableColumns}
          rows={visibleRows}
          loading={isLoading || isLoadingAttribute || (["pricing", "durations"].includes(resourceKey) && isLoadingProductOptions)}
          meta={tableMeta}
          searchTerm={searchTerm}
          onPageChange={(nextPage, nextLimit) => {
            setPage(nextPage);
            setLimit(nextLimit);
          }}
          onRowClick={resourceKey === "product-attributes"
            ? (row) => navigate(`/catalog/product-attribute-values?attributeId=${row._id}`)
            : undefined}
          canWrite={canWrite}
          canDelete={canDelete}
          actions={[
            ...(resourceKey === "product-attributes"
              ? [{
                  id: "values",
                  label: "Manage values",
                  icon: <ListAltOutlined fontSize="small" />,
                  require: "write",
                  onClick: (row) => navigate(`/catalog/product-attribute-values?attributeId=${row._id}`),
                  hidden: () => !canUpdateResource,
                }]
              : []),
            {
              id: "activate",
              label: COMMON.ACTIVATE,
              icon: <CheckCircleOutline fontSize="small" />,
              require: "write",
              onClick: handleActivate,
              hidden: (row) => resourceKey === "durations" || row.isActive !== false || !canUpdateResource,
            },
            {
              id: "edit",
              label: COMMON.EDIT,
              icon: <EditOutlined fontSize="small" />,
              require: "write",
              onClick: setEditor,
              hidden: () => !canUpdateResource,
            },
            {
              id: "remove",
              label: COMMON.DELETE,
              icon: <Block fontSize="small" />,
              require: "delete",
              onClick: setRemoveRow,
              hidden: (row) => resourceKey === "durations" || row.isActive === false,
            },
          ]}
        />
      ) : null}
      {resourceKey === "pricing" ? (
        <ProductPricingDialog
          open={Boolean(editor)}
          title={editor?._id ? COMMON.EDIT : config.title}
          initialValues={editor}
          existingRows={tableRows}
          onClose={() => setEditor(null)}
          onSubmit={handleSave}
        />
      ) : (
        <FormDialog
          open={Boolean(editor)}
          title={editor?._id ? COMMON.EDIT : config.title}
          fields={config.fields}
          initialValues={editor}
          onClose={() => setEditor(null)}
          onSubmit={handleSave}
          isBusy={isLoadingLocationOptions}
          extraOptions={
            resourceKey === "states"
              ? {
                  stateOptions: toOptions(
                    locationOptions?.states || [],
                    "stateName",
                    "stateName",
                  ),
                  districtOptions: toOptions(
                    locationOptions?.districts || [],
                    "districtName",
                    "districtName",
                  ),
                }
              : undefined
          }
        />
      )}
      <ConfirmDialog
        open={Boolean(removeRow)}
        title={CONFIRM.DELETE_TITLE}
        body={CONFIRM.DELETE_BODY}
        onClose={() => setRemoveRow(null)}
        onConfirm={async () => {
          await removeMaster(config.endpoint, removeRow._id);
          notify({ severity: "success", message: COMMON.DELETED });
          setRemoveRow(null);
          reload();
        }}
      />
    </PageStack>
  );
};

export default Masters;
