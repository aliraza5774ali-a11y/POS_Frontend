import { useSelector } from "react-redux";
import { useMemo } from "react";

export default function usePermissions() {
  const { user } = useSelector((state) => state.auth);

  const permissionSet = useMemo(
    () => new Set(user?.permissions || []),
    [user?.permissions]
  );

  const can = (key) => !key || permissionSet.has(key);
  const canAny = (keys = []) => keys.some((k) => permissionSet.has(k));
  const canAll = (keys = []) => keys.every((k) => permissionSet.has(k));

  return { can, canAny, canAll, isAdminLabel: user?.role === "admin", permissions: permissionSet };
}