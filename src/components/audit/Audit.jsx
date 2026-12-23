/**
 * @file Audit.jsx
 * @description Read-only audit log table with filters and before/after inspection.
 */
import { useState } from "react";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import InputAdornment from "@mui/material/InputAdornment";
import SearchIcon from "@mui/icons-material/Search";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import FilterListIcon from "@mui/icons-material/FilterList";
import { AUDIT, COMMON } from "../../constants/Content.js";
import { listAuditLogs } from "../../services/api.js";
import { useApi } from "../../hooks/useApi.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import DataTable from "../common/DataTable.jsx";
import EmptyState from "../common/EmptyState.jsx";
import PageHeader from "../common/PageHeader.jsx";
import { ErrorBanner, FilterRow, GrowBox, PageStack } from "../../theme/styles/common.styles.js";

/** Retryable error strip. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message || "Request failed."}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

/** JSON diff viewer for before/after. */
const DiffBlock = ({ label, value }) => (
  <Box>
    <Typography
      variant="overline"
      color="text.secondary"
      sx={{ display: "block", mb: 0.75, fontWeight: 700 }}
    >
      {label}
    </Typography>
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderRadius: 1.5,
        border: 1,
        borderColor: "divider",
        bgcolor: "action.hover",
        fontFamily: "monospace",
        fontSize: "0.78rem",
        lineHeight: 1.6,
        overflowX: "auto",
        whiteSpace: "pre",
        color: "text.primary",
        maxHeight: 320,
        overflowY: "auto",
      }}
      component="pre"
    >
      {JSON.stringify(value || {}, null, 2)}
    </Paper>
  </Box>
);

/** Renders audit history with a change inspection dialog. */
const Audit = () => {
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [performedBy, setPerformedBy] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [selected, setSelected] = useState(null);
  const debouncedEntity = useDebounce(entity);
  const { data, meta, isLoading, error, reload } = useApi(
    () => listAuditLogs({ entity: debouncedEntity, action, performedBy, from, to, page, limit }),
    [debouncedEntity, action, performedBy, from, to, page, limit]
  );

  return (
    <PageStack>
      <PageHeader title="Audit Logs" />

      {/* Filter bar */}
      <FilterRow>
        <GrowBox>
          <TextField
            size="small"
            placeholder="Filter by entity or module…"
            value={entity}
            onChange={(e) => setEntity(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: "text.secondary" }} />
                </InputAdornment>
              ),
            }}
          />
        </GrowBox>
        <TextField
          size="small"
          label={AUDIT.ACTION}
          select
          value={action}
          sx={{ flex: "1 1 190px", minWidth: 180 }}
          onChange={(e) => setAction(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <FilterListIcon fontSize="small" sx={{ color: "text.secondary" }} />
              </InputAdornment>
            ),
          }}
        >
          <MenuItem value="">All actions</MenuItem>
          <MenuItem value="CREATE">Create</MenuItem>
          <MenuItem value="UPDATE">Update</MenuItem>
          <MenuItem value="DELETE">Deactivate</MenuItem>
        </TextField>
        <TextField
          size="small"
          label={AUDIT.USER}
          value={performedBy}
          sx={{ flex: "1 1 190px", minWidth: 180 }}
          onChange={(e) => setPerformedBy(e.target.value)}
        />
        <TextField
          size="small"
          type="date"
          label={AUDIT.FROM}
          value={from}
          sx={{ flex: "1 1 190px", minWidth: 180 }}
          onChange={(e) => setFrom(e.target.value)}
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          size="small"
          type="date"
          label={AUDIT.TO}
          value={to}
          sx={{ flex: "1 1 190px", minWidth: 180 }}
          onChange={(e) => setTo(e.target.value)}
          InputLabelProps={{ shrink: true }}
        />
      </FilterRow>

      {/* Error */}
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}

      {/* Empty */}
      {!isLoading && !error && !(data || []).length ? <EmptyState message={AUDIT.EMPTY} /> : null}

      {/* Table */}
      {(isLoading || (data || []).length > 0) ? (
        <DataTable
          columns={AUDIT.COLUMNS}
          rows={data}
          loading={isLoading}
          meta={meta}
          onPageChange={(nextPage, nextLimit) => {
            setPage(nextPage);
            setLimit(nextLimit);
          }}
          actions={[{ id: "view", label: AUDIT.VIEW, onClick: setSelected }]}
        />
      ) : null}

      {/* Change inspection dialog */}
      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { borderRadius: 2.5 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>{AUDIT.VIEW}</DialogTitle>
        <Divider />
        <DialogContent>
          <Stack gap={2.5} sx={{ pt: 1 }}>
            <DiffBlock label={AUDIT.BEFORE} value={selected?.before} />
            <DiffBlock label={AUDIT.AFTER} value={selected?.after} />
          </Stack>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button variant="outlined" onClick={() => setSelected(null)}>
            {COMMON.CLOSE}
          </Button>
        </DialogActions>
      </Dialog>
    </PageStack>
  );
};

export default Audit;
