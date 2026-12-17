/**
 * @file DataTable.jsx
 * @description Server-paginated table that collapses to cards on small screens.
 */
import { useState } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TablePagination from "@mui/material/TablePagination";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Box from "@mui/material/Box";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import MoreVert from "@mui/icons-material/MoreVert";
import { COMMON } from "../../constants/Content.js";
import { formatCurrency, formatDate, formatDateTime, formatTime, getByPath, humanize } from "../../utils/format.js";
import { Loader } from "./Loader.jsx";
import StatusChip from "./StatusChip.jsx";
import {
  DesktopTable,
  MobileCard,
  MobileCardList,
  TablePaper,
} from "../../theme/styles/common.styles.js";

/** Formats a cell from column flags. */
const highlightMatches = (text, searchTerm) => {
  const term = searchTerm?.trim();
  if (!term) return text;
  const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = String(text).split(new RegExp(`(${escapedTerm})`, "gi"));

  return parts.map((part, index) =>
    part.toLowerCase() === term.toLowerCase() ? (
      <Box
        key={index}
        component="mark"
        sx={(theme) => ({
          backgroundColor: theme.palette.searchHighlight,
          color: "text.primary",
          borderRadius: "2px",
          px: "1px",
        })}
      >
        {part}
      </Box>
    ) : (
      part
    )
  );
};

const renderValue = (row, column, index, searchTerm) => {
  if (typeof column.render === "function") {
    return column.render(row, column, index);
  }
  if (column.serial) return index + 1;
  const value = getByPath(row, column.key);
  if (column.availability) {
    return (
      <StatusChip
        code={value ? "AVAILABLE" : "UNAVAILABLE"}
        label={value ? "Available" : "Unavailable"}
      />
    );
  }
  if (column.status) return <StatusChip code={value} />;
  if (column.currency) return formatCurrency(value);
  if (column.datetime) return formatDateTime(value);
  if (column.date) return formatDate(value);
  if (column.time) return formatTime(value);
  if (column.boolean) return humanize(Boolean(value));
  if (value === null || value === undefined || value === "") return "—";
  return highlightMatches(String(value), searchTerm);
};

/**
 * Shared action-icon theme keeps row actions consistent across the app.
 * Every icon action uses teal; only deactivate/delete uses red.
 */
const getActionColor = (action) => {
  const actionId = String(action.id || "").toLowerCase();
  const label = String(action.label || "").toLowerCase();
  if (["remove", "delete", "deactivate"].includes(actionId) || label.includes("deactivate")) return "error";
  return "primary";
};

/** Compact row-action menu. */
const RowMenu = ({ row, actions, canWrite, canDelete }) => {
  const [anchor, setAnchor] = useState(null);
  const visible = (actions || []).filter((action) => {
    if (action.require === "write" && !canWrite) return false;
    if (action.require === "delete" && !canDelete) return false;
    if (action.hidden?.(row)) return false;
    return true;
  });
  if (!visible.length) return null;
  if (visible.every((action) => action.icon)) {
    return (
      <Stack direction="row" spacing={0.25} justifyContent="flex-end">
        {visible.map((action) => (
          <Tooltip key={action.id} title={action.tooltip || action.label}>
            <IconButton
              aria-label={action.label}
              size="small"
              onClick={(event) => {
                event.stopPropagation();
                action.onClick(row);
              }}
              sx={(theme) => {
                const color = getActionColor(action);
                return {
                  color: theme.palette[color].main,
                  "&:hover": {
                    color: theme.palette[color].dark,
                  },
                };
              }}
            >
              {action.icon}
            </IconButton>
          </Tooltip>
        ))}
      </Stack>
    );
  }
  return (
    <>
      <IconButton aria-label={COMMON.ACTIONS} onClick={(event) => setAnchor(event.currentTarget)}>
        <MoreVert />
      </IconButton>
      <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}>
        {visible.map((action) => (
          <MenuItem
            key={action.id}
            onClick={() => {
              setAnchor(null);
              action.onClick(row);
            }}
          >
            {action.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

/** Renders a paginated data table with mobile cards. */
export const DataTable = ({
  columns,
  rows: inputRows,
  meta,
  onPageChange,
  onRowClick,
  actions,
  canWrite,
  canDelete,
  searchTerm = "",
  loading = false,
}) => {
  const rows = Array.isArray(inputRows) ? inputRows : [];
  const page = (meta?.page || 1) - 1;
  const limit = meta?.limit || 20;
  const total = meta?.total || rows.length;

  return (
    <>
      <TablePaper elevation={1}>
        <DesktopTable>
          <Table stickyHeader sx={{ tableLayout: "fixed" }}>
            <TableHead>
              <TableRow>
                {columns.map((column) => (
                  <TableCell key={column.key} width={column.width} align={column.align || "center"}>{column.label}</TableCell>
                ))}
                {actions?.length ? <TableCell width={112} align="right">{COMMON.ACTIONS}</TableCell> : null}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={columns.length + (actions?.length ? 1 : 0)}>
                    <Loader fullScreen={false} minHeight={160} />
                  </TableCell>
                </TableRow>
              ) : rows.map((row, rowIndex) => (
                <TableRow key={row._id || row.id} hover onClick={() => onRowClick?.(row)}>
                  {columns.map((column) => (
                    <TableCell
                      key={column.key}
                      width={column.width}
                      align={column.align || "center"}
                      sx={{
                        verticalAlign: "middle",
                        whiteSpace: column.align === "left" ? "normal" : "nowrap",
                        overflowWrap: column.align === "left" ? "anywhere" : "normal",
                      }}
                    >
                      {renderValue(row, column, rowIndex, searchTerm)}
                    </TableCell>
                  ))}
                  {actions?.length ? (
                      <TableCell width={112} align="right" onClick={(event) => event.stopPropagation()}>
                      <RowMenu row={row} actions={actions} canWrite={canWrite} canDelete={canDelete} />
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DesktopTable>
        {!loading ? (
          <TablePagination
            component="div"
            count={total}
            page={page}
            rowsPerPage={limit}
            onPageChange={(_e, next) => onPageChange?.(next + 1, limit)}
            onRowsPerPageChange={(event) => onPageChange?.(1, Number(event.target.value))}
            rowsPerPageOptions={[10, 20, 50]}
          />
        ) : null}
      </TablePaper>
      <MobileCardList>
        {loading ? <Loader fullScreen={false} /> : rows.map((row, rowIndex) => (
          <MobileCard key={row._id || row.id} elevation={1} onClick={() => onRowClick?.(row)}>
            <Stack>
              {columns.slice(0, 4).map((column) => (
                <Typography key={column.key} variant="body2">
                  {column.label}: {column.status || column.currency || column.boolean ? null : renderValue(row, column, rowIndex, searchTerm)}
                </Typography>
              ))}
              {columns.some((column) => column.status) ? renderValue(row, columns.find((column) => column.status), rowIndex) : null}
              <RowMenu row={row} actions={actions} canWrite={canWrite} canDelete={canDelete} />
            </Stack>
          </MobileCard>
        ))}
      </MobileCardList>
    </>
  );
};

export default DataTable;
