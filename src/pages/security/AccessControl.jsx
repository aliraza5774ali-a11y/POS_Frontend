import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import usePermissions from "../../hooks/usePermissions.js";

const PRIMARY = "#1ec2bc";

const TABS = [
  { to: "groups", label: "Groups", permission: "ACCESS.GROUPS.READ" },
  { to: "users", label: "Users", permission: "ACCESS.USER_GROUPS.READ" },
  { to: "permissions", label: "Permissions", permission: "ACCESS.PERMISSIONS.READ" },
];

function PageShell({ children }) {
  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900">
      <main className="mx-auto w-full max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}

function Card({ className = "", children }) {
  return <div className={`rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 ${className}`}>{children}</div>;
}

const AccessControl = () => {
  const { can } = usePermissions();
  const visibleTabs = TABS.filter((t) => !t.permission || can(t.permission));

  return (
    <PageShell>
      <div>
        <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">Access Control</h1>
        <p className="text-sm text-slate-400">Manage groups, permissions, and user assignments.</p>
      </div>

      <Card className="overflow-hidden border-l-[6px] border-l-[#1ec2bc]">
        <div className="flex flex-wrap gap-2 px-4 py-4 sm:px-5">
          {visibleTabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-[#1ec2bc]/10 text-[#149490] ring-1 ring-[#1ec2bc]/20"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </Card>

      <Outlet />
    </PageShell>
  );
};

export default AccessControl;