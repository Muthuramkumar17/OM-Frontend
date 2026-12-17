import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useBlocker } from "react-router-dom";
import { ROUTES } from "../constants/routes.js";

const UnsavedChangesContext = createContext(null);
const UNSAVED_CHANGES_MESSAGE = "You have unsaved changes. Are you sure you want to leave this page?";

export const UnsavedChangesProvider = ({ children }) => {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const hasUnsavedChangesRef = useRef(false);
  const editedDialogRef = useRef(null);
  const manualDirtyRef = useRef(false);
  const dialogDirtyRef = useRef(false);
  const updateDirtyState = useCallback(() => {
    const isDirty = manualDirtyRef.current || dialogDirtyRef.current;
    hasUnsavedChangesRef.current = isDirty;
    setHasUnsavedChanges(isDirty);
  }, []);
  const setDirty = useCallback((isDirty) => {
    manualDirtyRef.current = Boolean(isDirty);
    updateDirtyState();
  }, [updateDirtyState]);
  const clearDialogDirty = useCallback(() => {
    editedDialogRef.current = null;
    dialogDirtyRef.current = false;
    updateDirtyState();
  }, [updateDirtyState]);
  const shouldBlock = useCallback(
    ({ currentLocation, nextLocation }) =>
      hasUnsavedChangesRef.current &&
      nextLocation.pathname !== ROUTES.LOGIN &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search ||
        currentLocation.hash !== nextLocation.hash),
    [],
  );
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    const markDialogEdited = (event) => {
      const dialog = event.target.closest?.('[role="dialog"]');
      if (!dialog) return;
      editedDialogRef.current = dialog;
      dialogDirtyRef.current = true;
      updateDirtyState();
    };
    const observer = new MutationObserver(() => {
      if (editedDialogRef.current && !editedDialogRef.current.isConnected) {
        editedDialogRef.current = null;
        dialogDirtyRef.current = false;
        updateDirtyState();
      }
    });

    document.addEventListener("input", markDialogEdited, true);
    document.addEventListener("change", markDialogEdited, true);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener("input", markDialogEdited, true);
      document.removeEventListener("change", markDialogEdited, true);
      observer.disconnect();
    };
  }, [updateDirtyState]);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm(UNSAVED_CHANGES_MESSAGE)) {
      setDirty(false);
      blocker.proceed();
    } else {
      blocker.reset();
    }
  }, [blocker.state, blocker.location, blocker.proceed, blocker.reset, setDirty]);

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [hasUnsavedChanges]);

  return (
    <UnsavedChangesContext.Provider value={{ setUnsavedChanges: setDirty, clearDialogDirty }}>
      {children}
    </UnsavedChangesContext.Provider>
  );
};

export const useUnsavedChanges = () => {
  const actions = useContext(UnsavedChangesContext);
  if (!actions) throw new Error("useUnsavedChanges must be used within UnsavedChangesProvider");
  return actions;
};
