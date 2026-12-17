/**
 * @file usePermission.js
 * @description Role flags from the authenticated user.
 */
import { useCallback, useMemo } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { PERMISSION } from "../constants/permissions.js";

const permissionFor = (permissions, module) => {
  const modulePermission = permissions?.[module];
  return modulePermission && typeof modulePermission === "object"
    ? modulePermission
    : {};
};

/** Exposes access checks backed by the authenticated user's database role. */
export const usePermission = () => {
  const { user } = useAuth();
  const permissions = useMemo(() => user?.roleId?.permissions || {}, [user?.roleId?.permissions]);

  const can = useCallback((module, action) => {
    const modulePermission = permissionFor(permissions, module);
    if (action === PERMISSION.READ) return modulePermission.canView === true;
    if (action === PERMISSION.WRITE) return modulePermission.canCreate === true || modulePermission.canUpdate === true;
    if (action === PERMISSION.CREATE) return modulePermission.canCreate === true;
    if (action === PERMISSION.UPDATE) return modulePermission.canUpdate === true;
    if (action === PERMISSION.DELETE) return modulePermission.canDelete === true;
    return false;
  }, [permissions]);

  const canRead = useCallback((module) => can(module, PERMISSION.READ), [can]);
  const canWrite = useCallback((module) => can(module, PERMISSION.WRITE), [can]);
  const canCreate = useCallback((module) => permissionFor(permissions, module).canCreate === true, [permissions]);
  const canUpdate = useCallback((module) => permissionFor(permissions, module).canUpdate === true, [permissions]);
  const canDelete = useCallback((module) => permissionFor(permissions, module).canDelete === true, [permissions]);

  return useMemo(() => ({
    canRead,
    canWrite,
    canCreate,
    canUpdate,
    canDelete,
    can,
    permissions,
  }), [canRead, canWrite, canCreate, canUpdate, canDelete, can, permissions]);
};

export default usePermission;
