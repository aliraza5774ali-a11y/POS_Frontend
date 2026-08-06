import React from "react";
import ModuleSection from "./ModuleSection";

export default function PermissionMatrix({ groupedCatalog, activeGroupPermissions, onToggle }) {
  const moduleNames = Object.keys(groupedCatalog);

  if (moduleNames.length === 0) {
    return (
      <div className="text-center py-16 text-slate-400 text-sm">
        No permissions found in the catalog.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {moduleNames.map((moduleName) => (
        <ModuleSection
          key={moduleName}
          moduleName={moduleName}
          permissions={groupedCatalog[moduleName]}
          activeGroupPermissions={activeGroupPermissions}
          onToggle={onToggle}
        />
      ))}
    </div>
  );
}