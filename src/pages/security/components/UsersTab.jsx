import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Search, UserPlus, Shield, KeyRound, Trash2, X, ChevronRight } from "lucide-react";

import {
  fetchAssignableUsers,
  fetchGroups,
  assignUserGroup,
} from "../../../features/accessControl/accessControlSlice";
import {
  createUser,
  updateUser,
  deleteUser,
} from "../../../features/users/userSlice";

const emptyNewUser = { username: "", email: "", password: "" };

function Avatar({ label }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[12px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
      {(label || "?").charAt(0).toUpperCase()}
    </div>
  );
}

function GroupPill({ name }) {
  if (!name) {
    return (
      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-500 dark:bg-slate-800 dark:text-slate-400">
        No group
      </span>
    );
  }
  return (
    <span className="rounded-full bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
      {name}
    </span>
  );
}

// ── Slide-in drawer: group assignment + reset password + delete ──────────
function UserDrawer({ user, groups, assigning, userSaving, onClose, onGroupChange, onResetPassword, onDelete }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const currentGroup = groups.find((g) => String(g.id) === String(user.group_id));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" onClick={onClose} />

      <div className="relative flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-[14px] font-semibold text-gray-900 dark:text-white">Manage User</h2>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:text-slate-500 dark:hover:bg-slate-800"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {/* User summary */}
          <div className="flex items-center gap-3">
            <Avatar label={user.username} />
            <div>
              <p className="text-[13px] font-semibold text-gray-900 dark:text-white">
                {user.name || user.full_name || user.username}
              </p>
              <p className="text-[11.5px] text-gray-500 dark:text-slate-400">{user.email || "No email on file"}</p>
            </div>
          </div>

          {/* Group assignment */}
          <div className="mt-6">
            <span className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-gray-700 dark:text-slate-300">
              <Shield size={13} /> Assigned Group
            </span>
            <select
              value={user.group_id ? String(user.group_id) : ""}
              onChange={(e) => onGroupChange(user.id, e.target.value)}
              disabled={!!assigning}
              className="h-9 w-full rounded-md border border-gray-200 bg-white px-2.5 text-[12.5px] text-gray-800 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="" disabled>
                No group assigned
              </option>
              {groups.map((g) => (
                <option key={g.id} value={String(g.id)}>
                  {g.name}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-gray-400 dark:text-slate-500">
              {currentGroup
                ? `This user's permissions come from the "${currentGroup.name}" group — edit them in the Groups tab.`
                : "Assign a group to grant this user permissions."}
            </p>
          </div>

          {/* Reset password */}
          <div className="mt-6 border-t border-gray-100 pt-5 dark:border-slate-800">
            <span className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-gray-700 dark:text-slate-300">
              <KeyRound size={13} /> Reset Password
            </span>
            <div className="flex gap-2">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password"
                className="h-9 flex-1 rounded-md border border-gray-200 bg-white px-2.5 text-[12.5px] text-gray-800 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                onClick={() => onResetPassword(newPassword, () => setNewPassword(""))}
                disabled={userSaving || !newPassword}
                className="rounded-md bg-primary-500 px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-50"
              >
                Update
              </button>
            </div>
          </div>

          {/* Danger zone */}
          <div className="mt-6 border-t border-gray-100 pt-5 dark:border-slate-800">
            <span className="mb-1.5 block text-[12px] font-medium text-rose-600 dark:text-rose-400">Danger Zone</span>
            {!confirmingDelete ? (
              <button
                onClick={() => setConfirmingDelete(true)}
                disabled={userSaving}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-rose-200 text-[12px] font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                <Trash2 size={13} /> Delete User
              </button>
            ) : (
              <div className="rounded-md border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-500/30 dark:bg-rose-500/5">
                <p className="text-[11.5px] text-rose-700 dark:text-rose-300">
                  Permanently delete <strong>{user.username}</strong>? This cannot be undone.
                </p>
                <div className="mt-2.5 flex justify-end gap-2">
                  <button
                    onClick={() => setConfirmingDelete(false)}
                    className="rounded-md px-3 py-1.5 text-[11.5px] font-medium text-gray-500 hover:bg-white dark:text-slate-400"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => onDelete()}
                    disabled={userSaving}
                    className="rounded-md bg-rose-600 px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    {userSaving ? "Deleting..." : "Confirm Delete"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const AccessControlUsers = () => {
  const dispatch = useDispatch();

  const {
    assignableUsers: users = [],
    groups = [],
    assignableUsersLoading: loading,
    saving: assigning,
  } = useSelector((state) => state.accessControl);

  const { saving: userSaving } = useSelector((state) => state.users);

  const [search, setSearch] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState(emptyNewUser);

  const [activeUserId, setActiveUserId] = useState(null);

  useEffect(() => {
    dispatch(fetchAssignableUsers());
    dispatch(fetchGroups());
  }, [dispatch]);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;
    return users.filter((u) => {
      const username = String(u.username || "").toLowerCase();
      const name = String(u.name || u.full_name || "").toLowerCase();
      const email = String(u.email || "").toLowerCase();
      return username.includes(term) || name.includes(term) || email.includes(term);
    });
  }, [search, users]);

  // Keep the drawer's user object in sync with the live list (e.g. after a group change)
  const activeUser = useMemo(() => users.find((u) => u.id === activeUserId) || null, [users, activeUserId]);

  const groupNameById = useMemo(() => new Map(groups.map((g) => [String(g.id), g.name])), [groups]);

  // ── Assign / change a user's group ──
  const handleGroupChange = async (userId, groupId) => {
    const result = await dispatch(assignUserGroup({ userId, groupId: Number(groupId) }));
    if (!result.error) {
      toast.success("User group updated successfully");
    } else {
      toast.error(result.payload || "Failed to update user group");
    }
  };

  // ── Create user ──
  const openCreate = () => {
    setNewUser(emptyNewUser);
    setCreateOpen(true);
  };

  const handleCreateUser = async () => {
    const username = newUser.username.trim();
    const password = newUser.password;

    if (!username || !password) {
      toast.error("Username and password are required");
      return;
    }

    const payload = { username, role: "user" };
    if (newUser.email.trim()) payload.email = newUser.email.trim();
    payload.password = password;

    const result = await dispatch(createUser(payload));
    if (!result.error) {
      toast.success("User created successfully");
      setCreateOpen(false);
      setNewUser(emptyNewUser);
      dispatch(fetchAssignableUsers());
    } else {
      toast.error(result.payload || "Failed to create user");
    }
  };

  // ── Delete user ──
  const handleDeleteUser = async (u) => {
    if (String(u.username || "").toLowerCase() === "admin") {
      toast.error("Cannot delete the master admin account");
      return;
    }

    const result = await dispatch(deleteUser(u.id));
    if (!result.error) {
      toast.success("User deleted successfully");
      setActiveUserId(null);
      dispatch(fetchAssignableUsers());
    } else {
      toast.error(result.payload || "Failed to delete user");
    }
  };

  // ── Reset password ──
  const handleResetPassword = async (password, onDone) => {
    if (!activeUser?.id) return;
    if (!password) {
      toast.error("Password is required");
      return;
    }

    const result = await dispatch(
      updateUser({
        id: activeUser.id,
        username: activeUser.username,
        role: activeUser.role || "user",
        password,
      })
    );
    if (!result.error) {
      toast.success("Password updated successfully");
      onDone?.();
    } else {
      toast.error(result.payload || "Failed to update password");
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 p-4 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-50 dark:bg-primary-500/15">
              <UserPlus className="h-[18px] w-[18px] text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <h2 className="text-[14px] font-semibold text-gray-900 dark:text-white">User Management</h2>
              <p className="text-[11.5px] text-gray-500 dark:text-slate-400">
                Create users, assign a security group, and manage credentials.
              </p>
            </div>
          </div>
          <button
            onClick={openCreate}
            disabled={userSaving}
            className="flex items-center gap-1.5 rounded-md bg-primary-500 px-3.5 py-2 text-[12px] font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-60"
          >
            <UserPlus className="h-[14px] w-[14px]" /> New User
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center justify-between gap-4 p-4 border-b border-gray-100 bg-gray-50/60 dark:border-slate-800 dark:bg-slate-800/30">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-gray-400 dark:text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..."
              className="w-full rounded-md border border-gray-200 bg-white py-2 pl-8 pr-3 text-[12.5px] text-gray-800 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="hidden shrink-0 text-[11.5px] text-gray-500 sm:block dark:text-slate-400">
            {loading ? "Loading..." : `${filteredUsers.length} users found`}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-gray-100 bg-gray-50/60 text-[10.5px] font-medium uppercase tracking-wide text-gray-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500">
              <tr>
                <th className="px-4 py-2.5">User</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Assigned Group</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800/60">
              {filteredUsers.map((u) => (
                <tr
                  key={u.id}
                  className="cursor-pointer hover:bg-gray-50/60 transition-colors dark:hover:bg-slate-800/30"
                  onClick={() => setActiveUserId(u.id)}
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar label={u.username} />
                      <span className="text-[12.5px] font-medium text-gray-800 dark:text-slate-200">
                        {u.name || u.full_name || u.username}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-[12px] text-gray-500 dark:text-slate-400">{u.email || "—"}</td>
                  <td className="px-4 py-2.5">
                    <GroupPill name={groupNameById.get(String(u.group_id))} />
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveUserId(u.id);
                        }}
                        className="flex h-8 items-center gap-1 rounded-md border border-gray-200 px-2.5 text-[11.5px] font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Manage <ChevronRight size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && filteredUsers.length === 0 && (
                <tr>
                  <td className="px-4 py-10 text-center text-[12.5px] text-gray-400 dark:text-slate-500" colSpan={4}>
                    No users found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Create User modal (unchanged logic) ── */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-lg border border-gray-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-semibold text-gray-900 dark:text-white">Create User</h2>
                <p className="mt-0.5 text-[11.5px] text-gray-500 dark:text-slate-400">
                  Access control is managed via groups.
                </p>
              </div>
              <button
                onClick={() => setCreateOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors dark:text-slate-500 dark:hover:bg-slate-800"
              >
                <X size={15} />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-gray-700 dark:text-slate-300">Username</span>
                <input
                  value={newUser.username}
                  onChange={(e) => setNewUser((p) => ({ ...p, username: e.target.value }))}
                  autoComplete="off"
                  className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-[12.5px] text-gray-900 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  autoFocus
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-gray-700 dark:text-slate-300">Email (optional)</span>
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-[12.5px] text-gray-900 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-gray-700 dark:text-slate-300">Initial Password</span>
                <input
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
                  autoComplete="new-password"
                  className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-[12.5px] text-gray-900 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setCreateOpen(false)}
                disabled={userSaving}
                className="rounded-md px-3.5 py-2 text-[12px] font-medium text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateUser}
                disabled={userSaving}
                className="rounded-md bg-primary-500 px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-60"
              >
                {userSaving ? "Creating..." : "Create User"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Manage User drawer (replaces inline Reset Pwd / Delete buttons) ── */}
      {activeUser && (
        <UserDrawer
          user={activeUser}
          groups={groups}
          assigning={assigning}
          userSaving={userSaving}
          onClose={() => setActiveUserId(null)}
          onGroupChange={handleGroupChange}
          onResetPassword={handleResetPassword}
          onDelete={() => handleDeleteUser(activeUser)}
        />
      )}
    </div>
  );
};

export default AccessControlUsers;