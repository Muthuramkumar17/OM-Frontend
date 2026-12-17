/**
 * @file NotifierContext.jsx
 * @description Global success/error snackbar.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import IconButton from "@mui/material/IconButton";
import Portal from "@mui/material/Portal";
import Slide from "@mui/material/Slide";
import { alpha } from "@mui/material/styles";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { setNotifyHandler } from "../services/api.js";

const NotifierContext = createContext(null);

/** Provides notify({ severity, message }) to the tree. */
export const NotifierProvider = ({ children }) => {
  const [toastQueue, setToastQueue] = useState([]);
  const nextToastId = useRef(0);
  const toast = toastQueue[0] || null;

  const notify = useCallback((payload, severity = "info") => {
    let nextToast;
    if (typeof payload === "string") {
      nextToast = { message: payload, severity: severity || "info" };
    } else if (payload && typeof payload === "object") {
      nextToast = { severity: "info", ...payload };
    } else {
      return;
    }
    nextToast.id = ++nextToastId.current;
    setToastQueue((current) => {
      const duplicate = current.some(
        (item) => item.message === nextToast.message && item.severity === nextToast.severity,
      );
      return duplicate ? current : [...current, nextToast];
    });
  }, []);

  const handleClose = () => setToastQueue((current) => current.slice(1));

  useEffect(() => {
    if (!toast) return undefined;
    const timeoutId = window.setTimeout(
      () => setToastQueue((current) => current.slice(1)),
      2000,
    );
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  useEffect(() => {
    setNotifyHandler(notify);
    return () => setNotifyHandler(null);
  }, [notify]);

  const value = useMemo(() => {
    const fn = (payload, severity) => notify(payload, severity);
    fn.notify = notify;
    return fn;
  }, [notify]);

  return (
    <NotifierContext.Provider value={value}>
      {children}
      <Portal>
        <div
          aria-live="polite"
          style={{
            position: "fixed",
            top: "calc(88px + env(safe-area-inset-top))",
            right: 16,
            zIndex: 1500,
            pointerEvents: "none",
            width: "fit-content",
            maxWidth: "calc(100vw - 32px)",
          }}
        >
          <Slide direction="left" in={Boolean(toast)} mountOnEnter unmountOnExit>
            <div
              style={{
                display: "inline-flex",
                width: "fit-content",
                maxWidth: "100%",
                pointerEvents: "auto",
              }}
            >
              {toast ? (
                <Alert
                  key={toast.id}
                  severity={toast.severity || "info"}
                  variant="filled"
                  action={
                    <IconButton
                      aria-label="Close notification"
                      onClick={handleClose}
                      size="small"
                      sx={{
                        color: "inherit",
                        p: 0.35,
                        mt: 0.1,
                        "&:hover": {
                          bgcolor: (theme) => alpha(theme.palette.common.white, 0.12),
                          color: "inherit",
                        },
                      }}
                    >
                      <CloseRounded sx={{ fontSize: 17 }} />
                    </IconButton>
                  }
                  sx={{
                    display: "flex",
                    width: "fit-content",
                    maxWidth: "min(440px, calc(100vw - 32px))",
                    boxSizing: "border-box",
                    border: 0,
                    borderRadius: "7px",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.16)",
                    bgcolor: (theme) => theme.palette[toast.severity || "info"]?.main || theme.palette.primary.main,
                    color: (theme) => theme.palette[toast.severity || "info"]?.contrastText || theme.palette.primary.contrastText,
                    px: 1.25,
                    py: 0.5,
                    alignItems: "center",
                    "& .MuiAlert-icon": {
                      py: 0.25,
                      color: "inherit",
                    },
                    "& .MuiAlert-message": {
                      py: 0.5,
                      fontWeight: 600,
                      lineHeight: 1.35,
                      flex: "0 1 auto",
                      minWidth: 0,
                      whiteSpace: "normal",
                      overflowWrap: "anywhere",
                    },
                    "& .MuiAlert-action": { py: 0, mr: 0, ml: 1.25, flexShrink: 0 },
                  }}
                >
                  {toast.message}
                </Alert>
              ) : null}
            </div>
          </Slide>
        </div>
      </Portal>
    </NotifierContext.Provider>
  );
};

/** Reads the notifier. */
export const useNotifier = () => {
  const ctx = useContext(NotifierContext);
  if (!ctx) throw new Error("useNotifier must be used within NotifierProvider");
  return ctx;
};

export default NotifierProvider;
