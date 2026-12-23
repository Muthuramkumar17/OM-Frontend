/**
 * @file Visits.jsx
 * @description Visit list, technician My Visits, and lifecycle actions.
 */
import { useState } from "react";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import { COMMON, VISIT_TYPES, VISITS } from "../../constants/Content.js";
import {
  cancelVisit,
  completeVisit,
  listMyVisits,
  listTechnicians,
  listVisits,
  listOrderStatuses,
  startVisit,
  updateOrderFulfillmentGroup,
} from "../../services/api.js";
import { useApi } from "../../hooks/useApi.js";
import { usePermission } from "../../hooks/usePermission.js";
import { formatTextField } from "../../utils/format.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { formatDateTime, humanize, todayIstDate } from "../../utils/format.js";
import PageHeader from "../common/PageHeader.jsx";
import DataTable from "../common/DataTable.jsx";
import { Loader } from "../common/Loader.jsx";
import EmptyState from "../common/EmptyState.jsx";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import FormDialog from "../common/FormDialog.jsx";
import StatusChip from "../common/StatusChip.jsx";
import { ErrorBanner, FilterBar, FilterRow, GrowBox, PageStack } from "../../theme/styles/common.styles.js";
import { FlagChipWrap, VisitCard } from "../../theme/styles/feature.styles.js";

/** Retryable error strip. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

const SITE_FIELDS = [
  { name: "notes", label: VISITS.NOTES, type: "text" },
  { name: "width", label: VISITS.WIDTH, type: "number" },
  { name: "height", label: VISITS.HEIGHT, type: "number" },
  { name: "unit", label: VISITS.UNIT, type: "text" },
  { name: "quotedAmount", label: VISITS.QUOTED, type: "number", required: true },
];

/** Shared visit actions for list and my-visits. */
const useVisitActions = (reload) => {
  const { notify } = useNotifier();
  const { canUpdate } = usePermission();
  const canWrite = canUpdate(PERMISSION_MODULE.VISITS);
  const canManageAllocation = canUpdate(PERMISSION_MODULE.TECHNICIAN_ALLOCATION);
  const [completeRow, setCompleteRow] = useState(null);
  const [cancelRow, setCancelRow] = useState(null);
  const [reason, setReason] = useState("");
  const [techRow, setTechRow] = useState(null);
  const [isReassign, setIsReassign] = useState(false);

  const run = async (fn, message) => {
    try {
      await fn();
      notify({ severity: "success", message: message || COMMON.SUCCESS });
      reload();
    } catch (err) {
      notify({ severity: "error", message: err.message });
    }
  };

  const actions = [
    {
      id: "start",
      label: VISITS.START,
      require: "write",
      hidden: (row) => !row.allowedActions?.canStartVisit,
      onClick: (row) => {
        const nextStep = row.workflow?.allowedNextSteps?.find((step) => step.action === "START_VISIT");
        return run(() => startVisit(row._id, {
          status: nextStep?.code,
          expectedVersion: row.workflow?.version,
          scheduleGroupKey: row.scheduleGroupKey,
          visitType: row.visitType,
        }));
      },
    },
    {
      id: "complete",
      label: VISITS.COMPLETE,
      require: "write",
      hidden: (row) => !row.allowedActions?.canCompleteVisit,
      onClick: setCompleteRow,
    },
    {
      id: "cancel",
      label: VISITS.CANCEL,
      require: "write",
      hidden: (row) => !row.allowedActions?.canCancel,
      onClick: setCancelRow,
    },
    {
      id: "allocate",
      label: VISITS.ALLOCATE,
      require: "allocation",
      hidden: (row) => !row.allowedActions?.canAssignTechnician || Boolean(row.technician),
      onClick: (row) => {
        setIsReassign(false);
        setTechRow(row);
      },
    },
    {
      id: "reassign",
      label: VISITS.REASSIGN,
      require: "allocation",
      hidden: (row) => !row.allowedActions?.canAssignTechnician,
      onClick: (row) => {
        setIsReassign(true);
        setTechRow(row);
      },
    },
  ];

  const dialogs = (
    <>
      <FormDialog
        open={Boolean(completeRow)}
        title={completeRow?.visitType === "SITE_VISIT" ? VISITS.SITE_REPORT : VISITS.COMPLETE}
        fields={completeRow?.visitType === "SITE_VISIT" ? SITE_FIELDS : []}
        onClose={() => setCompleteRow(null)}
        onSubmit={async (body) => {
          const nextStep = completeRow.workflow?.allowedNextSteps?.find((step) => step.action === "COMPLETE_VISIT");
          await completeVisit(completeRow._id, {
            ...body,
            status: nextStep?.code,
            expectedVersion: completeRow.workflow?.version,
            scheduleGroupKey: completeRow.scheduleGroupKey,
            visitType: completeRow.visitType,
          });
          notify({ severity: "success", message: COMMON.SUCCESS });
          setCompleteRow(null);
          reload();
        }}
      />
      <ConfirmDialog
        open={Boolean(cancelRow)}
        title={VISITS.CANCEL}
        body={VISITS.REASON}
        onClose={() => setCancelRow(null)}
        onConfirm={() => {
          run(() => cancelVisit(cancelRow._id, {
            reason,
            note: reason,
            status: cancelRow.workflow?.allowedActions?.cancelStatus,
            expectedVersion: cancelRow.workflow?.version,
            scheduleGroupKey: cancelRow.scheduleGroupKey,
            visitType: cancelRow.visitType,
          }));
          setCancelRow(null);
        }}
      >
        <TextField
          label={VISITS.REASON}
          value={reason}
          onChange={(event) =>
            setReason(formatTextField("reason", event.target.value))
          }
        />
      </ConfirmDialog>
      <FormDialog
        open={Boolean(techRow)}
        title={isReassign ? VISITS.REASSIGN : VISITS.ALLOCATE}
        fields={[{ name: "technicianId", label: VISITS.TECHNICIAN, type: "select", ref: "technicians", required: true }]}
        extraOptions={{}}
        onClose={() => setTechRow(null)}
        onSubmit={async (body) => {
          await updateOrderFulfillmentGroup(
            techRow._id,
            techRow.scheduleGroupKey,
            { ...body, expectedVersion: techRow.workflow?.version },
            techRow.visitType === "SITE_VISIT" ? "SITE_VISIT" : "DELIVERY",
          );
          notify({ severity: "success", message: COMMON.SUCCESS });
          setTechRow(null);
          reload();
        }}
      />
    </>
  );

  return {
    actions: actions.filter((action) =>
      action.require === "allocation" ? canManageAllocation : canWrite,
    ),
    dialogs,
    canWrite: canWrite || canManageAllocation,
  };
};

/** Filterable operations visit list. */
export const Visits = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [date, setDate] = useState(todayIstDate());
  const [status, setStatus] = useState("");
  const [visitType, setVisitType] = useState("");
  const [technician, setTechnician] = useState("");
  const { canRead } = usePermission();
  const canViewTechnicians = canRead(PERMISSION_MODULE.TECHNICIANS);
  const techQuery = useApi(
    () => canViewTechnicians ? listTechnicians({ limit: 100 }) : Promise.resolve({ data: [] }),
    [canViewTechnicians],
  );
  const statusQuery = useApi(() => listOrderStatuses(), []);
  const { data, meta, isLoading, error, reload } = useApi(
    () => listVisits({ page, limit, date, status, visitType, technician }),
    [page, limit, date, status, visitType, technician]
  );
  const { actions, dialogs, canWrite } = useVisitActions(reload);

  return (
    <PageStack>
      <PageHeader title={VISITS.TITLE} />
      <FilterBar>
        <TextField type="date" label={VISITS.DATE} value={date} onChange={(event) => setDate(event.target.value)} InputLabelProps={{ shrink: true }} />
        <TextField select label={VISITS.STATUS} value={status} onChange={(event) => setStatus(event.target.value)}>
          <MenuItem value="">All</MenuItem>
          {(statusQuery.data || []).filter((status) => status.trackingSteps?.length).map((status) => (
            <MenuItem key={status.code} value={status.code}>{status.label}</MenuItem>
          ))}
        </TextField>
        <TextField select label={VISITS.TYPE} value={visitType} onChange={(event) => setVisitType(event.target.value)}>
          <MenuItem value="">All</MenuItem>
          {VISIT_TYPES.map((code) => (
            <MenuItem key={code} value={code}>{humanize(code)}</MenuItem>
          ))}
        </TextField>
        {canViewTechnicians ? <GrowBox>
          <TextField select label={VISITS.TECHNICIAN} value={technician} onChange={(event) => setTechnician(event.target.value)}>
            <MenuItem value="">All</MenuItem>
            {(techQuery.data || []).map((row) => (
              <MenuItem key={row._id} value={row._id}>{row.name}</MenuItem>
            ))}
          </TextField>
        </GrowBox> : null}
      </FilterBar>
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}
      {!isLoading && !(data || []).length ? <EmptyState message={VISITS.EMPTY} /> : null}
      {(isLoading || (data || []).length > 0) ? (
        <DataTable
          columns={[
            ...VISITS.COLUMNS,
            { key: "isAllocated", label: VISITS.UNALLOCATED, boolean: true },
          ]}
          rows={data || []}
          loading={isLoading}
          meta={meta}
          onPageChange={(next, nextLimit) => {
            setPage(next);
            setLimit(nextLimit);
          }}
          canWrite={canWrite}
          actions={actions}
        />
      ) : null}
      {dialogs}
    </PageStack>
  );
};

/** Card list of visits assigned to the signed-in technician. */
export const MyVisits = ({ history = false }) => {
  const { data, isLoading, error, reload } = useApi(  () => listMyVisits({ limit: 50, workflowGroup: history ? "COMPLETED" : undefined }), [history]);
  const { actions, dialogs } = useVisitActions(reload);

  return (
    <PageStack>
      <PageHeader title={history ? "Visit history" : VISITS.MY_TITLE} />
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}
      {!isLoading && !(data || []).length ? <EmptyState message={history ? "No completed visits are available yet." : "No visits are assigned to you today."} /> : null}
      {isLoading ? <Loader fullScreen={false} /> : null}
      {(data || []).map((visit) => (
        <VisitCard key={visit._id} elevation={1}>
          <FlagChipWrap>
            <StatusChip code={visit.visitType} />
            <StatusChip code={visit.status} label={visit.workflow?.displayStatus?.label} tone={visit.workflow?.displayStatus?.tone} />
            {visit.isAllocated === false ? <StatusChip label={VISITS.UNALLOCATED} tone="neutral" /> : null}
          </FlagChipWrap>
          <Typography variant="h4">{visit.customer?.fullName}</Typography>
          <Typography variant="body2">{formatDateTime(visit.scheduledStart)}</Typography>
          <FilterRow>
            {!history && actions
              .filter((action) => !action.hidden?.(visit))
              .map((action) => (
                <Button key={action.id} size="small" onClick={() => action.onClick(visit)}>
                  {action.label}
                </Button>
              ))}
          </FilterRow>
        </VisitCard>
      ))}
      {dialogs}
    </PageStack>
  );
};

export default Visits;
