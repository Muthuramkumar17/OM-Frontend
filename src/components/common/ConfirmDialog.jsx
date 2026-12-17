/**
 * @file ConfirmDialog.jsx
 * @description Destructive-action confirmation.
 */
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { COMMON } from "../../constants/Content.js";

/** Asks the user to confirm a destructive action. */
export const ConfirmDialog = ({ open, title, body, confirmLabel = COMMON.CONFIRM, onClose, onConfirm, isBusy, children }) => (
  <Dialog
    open={open}
    onClose={(event, reason) => {
      if (!isBusy) onClose?.(event, reason);
    }}
    fullWidth
    maxWidth="xs"
  >
    <DialogTitle>{title}</DialogTitle>
    <DialogContent>
      <Typography variant="body2" sx={{ lineHeight: 1.5 }}>{body}</Typography>
      {children ? <Box sx={{ mt: 2 }}>{children}</Box> : null}
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose} disabled={isBusy}>{COMMON.CANCEL}</Button>
      <Button color="error" variant="contained" onClick={onConfirm} disabled={isBusy}>
        {confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
);

export default ConfirmDialog;
