import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Search, UserPlus, Shield, KeyRound, Trash2, X } from "lucide-react";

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

const AccessControlUsers = () => {
  const dispatch = useDispatch();

  // Users list + groups + per-user group assignment live in accessControlSlice
  const {
    assignableUsers: users = [],
    groups = [],
    assignableUsersLoading: loading,
    saving: assigning, // keyed truthy flag while assignUserGroup is in flight
  } = useSelector((state) => state.accessControl);

  // Create / delete / reset-password go through userSlice — accessControlSlice
  // has no thunks for those, this is the slice that already does user CRUD.
  const { saving: userSaving } = useSelector((state) => state.users);

  const [search, setSearch] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState(emptyNewUser);

  const [pwdOpen, setPwdOpen] = useState(false);
  const [activeUser, setActiveUser] = useState(null);
  const [newPassword, setNewPassword] = useState("");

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

  // ── Assign / change a user's group — single-select, matches assignUserGroup's shape ──
  const handleGroupChange = async (userId, groupId) => {
    const result = await dispatch(assignUserGroup({ userId, groupId: Number(groupId) }));
    if (!result.error) {
      toast.success("User group updated successfully");
    } else {
      // rejectWithValue puts the real server message in `payload`, not `error.message`
      toast.error(result.payload || "Failed to update user group");
    }
  };

  // ── Create user (userSlice) ──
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
      dispatch(fetchAssignableUsers()); // refresh this list — separate from userSlice.items
    } else {
      toast.error(result.payload || "Failed to create user");
    }
  };

  // ── Delete user (userSlice) ──
  const handleDeleteUser = async (u) => {
    if (String(u.username || "").toLowerCase() === "admin") {
      toast.error("Cannot delete the master admin account");
      return;
    }
    if (!confirm(`Are you sure you want to delete user ${u.username}?`)) return;

    const result = await dispatch(deleteUser(u.id));
    if (!result.error) {
      toast.success("User deleted successfully");
      dispatch(fetchAssignableUsers());
    } else {
      toast.error(result.payload || "Failed to delete user");
    }
  };

  // ── Reset password (userSlice.updateUser, password-only) ──
  const openResetPassword = (u) => {
    setActiveUser(u);
    setNewPassword("");
    setPwdOpen(true);
  };

  const handleResetPassword = async () => {
    if (!activeUser?.id) return;
    if (!newPassword) {
      toast.error("Password is required");
      return;
    }
    if (!confirm(`Reset password for ${activeUser.username}?`)) return;

    const result = await dispatch(
      updateUser({
        id: activeUser.id,
        username: activeUser.username,
        role: activeUser.role || "user",
        password: newPassword,
      })
    );
    if (!result.error) {
      toast.success("Password updated successfully");
      setPwdOpen(false);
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
                <tr key={u.id} className="hover:bg-gray-50/60 transition-colors dark:hover:bg-slate-800/30">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[10.5px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                        {(u.username || "?").charAt(0).toUpperCase()}
                      </div>
                      <span className="text-[12.5px] font-medium text-gray-800 dark:text-slate-200">
                        {u.name || u.full_name || u.username}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-[12px] text-gray-500 dark:text-slate-400">{u.email || "—"}</td>
                  <td className="px-4 py-2.5">
                    <select
                      value={u.group_id ? String(u.group_id) : ""}
                      onChange={(e) => handleGroupChange(u.id, e.target.value)}
                      disabled={!!assigning}
                      className="h-8 w-48 rounded-md border border-gray-200 bg-white px-2 text-[12px] text-gray-800 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => openResetPassword(u)}
                        className="flex h-8 items-center gap-1.5 rounded-md border border-gray-200 px-2.5 text-[11.5px] font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <KeyRound size={13} /> Reset Pwd
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u)}
                        disabled={userSaving}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-rose-500 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:hover:bg-rose-500/10"
                        title="Delete user"
                      >
                        <Trash2 size={15} />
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

      {/* ── Create User modal ── */}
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

      {/* ── Reset Password modal ── */}
      {pwdOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-lg border border-gray-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-semibold text-gray-900 dark:text-white">Reset Password</h2>
                <p className="mt-0.5 text-[11.5px] text-gray-500 dark:text-slate-400">
                  {activeUser ? `Set a new password for ${activeUser.username}` : ""}
                </p>
              </div>
              <button
                onClick={() => setPwdOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors dark:text-slate-500 dark:hover:bg-slate-800"
              >
                <X size={15} />
              </button>
            </div>

            <div className="mt-4">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-gray-700 dark:text-slate-300">New Password</span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoFocus
                  className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-[12.5px] text-gray-900 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setPwdOpen(false)}
                disabled={userSaving}
                className="rounded-md px-3.5 py-2 text-[12px] font-medium text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleResetPassword}
                disabled={userSaving}
                className="rounded-md bg-primary-500 px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-60"
              >
                {userSaving ? "Saving..." : "Update Password"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccessControlUsers;