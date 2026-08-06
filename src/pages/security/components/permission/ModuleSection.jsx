import React from "react";
import PermissionCheckbox from "./PermissionCheckbox";

export default function ModuleSection({ moduleName, permissions, activeGroupPermissions, onToggle }) {
  return (
    <div className="border border-slate-100 rounded-lg overflow-hidden">
      <div className="bg-slate-50 px-4 py-2 border-b border-slate-100">
        <h3 className="text-sm font-semibold text-slate-700">{moduleName}</h3>
      </div>
      <div className="p-4 flex flex-wrap gap-x-6 gap-y-3">
        {permissions.map((perm) => (
          <PermissionCheckbox
            key={perm.id || perm.permission_key}
            permission={perm}
            checked={activeGroupPermissions.some((p) => p.permission_id === perm.id)}
            onToggle={onToggle}
          />
        ))}
      </div>
    </div>
  );
}