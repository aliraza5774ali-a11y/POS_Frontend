import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchGroupsRequest,
  createGroupRequest,
  updateGroupRequest,
  deleteGroupRequest,
  fetchCatalogRequest,
  fetchGroupPermissionsRequest,
  updateGroupPermissionsRequest,
  fetchAssignableUsersRequest,
  assignUserGroupRequest,
  fetchIpLogsRequest,
  fetchSettingsRequest,
  updateSettingsRequest,
  fetchMyPermissionsRequest,
} from "./accessControlAPI";
import { setPermissions } from "../auth/authSlice";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

// ── Groups ─────────────────────────────────────────────────────────────
export const fetchGroups = createAsyncThunk(
  "accessControl/fetchGroups",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchGroupsRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load groups."));
    }
  }
);

export const createGroup = createAsyncThunk(
  "accessControl/createGroup",
  async (payload, { rejectWithValue }) => {
    try {
      return await createGroupRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not create group."));
    }
  }
);

export const updateGroup = createAsyncThunk(
  "accessControl/updateGroup",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateGroupRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update group."));
    }
  }
);

export const deleteGroup = createAsyncThunk(
  "accessControl/deleteGroup",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteGroupRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete group."));
    }
  }
);

// ── Catalog ────────────────────────────────────────────────────────────
export const fetchCatalog = createAsyncThunk(
  "accessControl/fetchCatalog",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchCatalogRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load the permission catalog."));
    }
  }
);

// ── Group <-> Permission ──────────────────────────────────────────────
export const fetchGroupPermissions = createAsyncThunk(
  "accessControl/fetchGroupPermissions",
  async (groupId, { rejectWithValue }) => {
    try {
      const rows = await fetchGroupPermissionsRequest(groupId);
      return { groupId, rows };
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load this group's permissions."));
    }
  }
);

// payload: { groupId, permissions: [{ permission_id, effect }] }
export const saveGroupPermissions = createAsyncThunk(
  "accessControl/saveGroupPermissions",
  async ({ groupId, permissions }, { rejectWithValue }) => {
    try {
      await updateGroupPermissionsRequest(groupId, permissions);
      return { groupId, permissions };
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not save group permissions."));
    }
  }
);

// ── Users <-> Group assignment ──────────────────────────────────────────
export const fetchAssignableUsers = createAsyncThunk(
  "accessControl/fetchAssignableUsers",
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchAssignableUsersRequest();
console.log("Users from API:", data);
return data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load users."));
    }
  }
);

export const assignUserGroup = createAsyncThunk(
  "accessControl/assignUserGroup",
  async ({ userId, groupId }, { rejectWithValue }) => {
    try {
      await assignUserGroupRequest(userId, groupId);
      return { userId, groupId };
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not assign user to group."));
    }
  }
);

// ── IP tracking ─────────────────────────────────────────────────────────
export const fetchIpLogs = createAsyncThunk(
  "accessControl/fetchIpLogs",
  async (params, { rejectWithValue }) => {
    try {
      return await fetchIpLogsRequest(params);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load IP logs."));
    }
  }
);

// ── Settings ────────────────────────────────────────────────────────────
export const fetchSettings = createAsyncThunk(
  "accessControl/fetchSettings",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchSettingsRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load settings."));
    }
  }
);

export const updateSettings = createAsyncThunk(
  "accessControl/updateSettings",
  async (fields, { rejectWithValue }) => {
    try {
      return await updateSettingsRequest(fields);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update settings."));
    }
  }
);

// ── Refresh my own permissions (e.g. after being reassigned to a new group) ──
// Also pushes the result into authSlice.permissions so the rest of the app
// (hasPermission selector, sidebar filtering, etc.) sees it immediately.
export const refreshMyPermissions = createAsyncThunk(
  "accessControl/refreshMyPermissions",
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const permissions = await fetchMyPermissionsRequest();
      dispatch(setPermissions(permissions));
      return permissions;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not refresh your permissions."));
    }
  }
);

const accessControlSlice = createSlice({
  name: "accessControl",
  initialState: {
    groups: [],
    groupsLoading: false,
    catalog: [],
    catalogLoading: false,
    // Assign-permissions screen state, keyed to whichever group is open.
    activeGroupId: null,
    activeGroupPermissions: [], // [{ permission_id, permission_key, module, effect }]
    activeGroupPermissionsLoading: false,
    // Assign-users screen state.
    assignableUsers: [],
    assignableUsersLoading: false,
    // IP logs.
    ipLogs: [],
    ipLogsTotal: 0,
    ipLogsLoading: false,
    // Settings.
    settings: null,
    settingsLoading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearAccessControlError(state) {
      state.error = null;
    },
    toggleDraftPermission(state, action) {
      const { permissionId, permission, effect = "ALLOW" } = action.payload;
      const idx = state.activeGroupPermissions.findIndex((p) => p.permission_id === permissionId);
      if (idx !== -1) {
        state.activeGroupPermissions.splice(idx, 1);
      } else {
        state.activeGroupPermissions.push({
          permission_id: permissionId,
          permission_key: permission?.permission_key,
          module: permission?.module,
          effect,
        });
      }
    },
    setDraftPermissions(state, action) {
      state.activeGroupPermissions = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Groups
      .addCase(fetchGroups.pending, (state) => {
        state.groupsLoading = true;
        state.error = null;
      })
      .addCase(fetchGroups.fulfilled, (state, action) => {
        state.groupsLoading = false;
        state.groups = action.payload;
      })
      .addCase(fetchGroups.rejected, (state, action) => {
        state.groupsLoading = false;
        state.error = action.payload;
      })
      .addCase(createGroup.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createGroup.fulfilled, (state, action) => {
        state.saving = false;
        state.groups.unshift(action.payload);
      })
      .addCase(createGroup.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateGroup.fulfilled, (state, action) => {
        const idx = state.groups.findIndex((g) => g.id === action.payload.id);
        if (idx !== -1) state.groups[idx] = action.payload;
      })
      .addCase(updateGroup.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteGroup.fulfilled, (state, action) => {
        state.groups = state.groups.filter((g) => g.id !== action.payload);
      })
      .addCase(deleteGroup.rejected, (state, action) => {
        state.error = action.payload;
      })

      // Catalog
      .addCase(fetchCatalog.pending, (state) => {
        state.catalogLoading = true;
      })
      .addCase(fetchCatalog.fulfilled, (state, action) => {
        state.catalogLoading = false;
        state.catalog = action.payload;
      })
      .addCase(fetchCatalog.rejected, (state, action) => {
        state.catalogLoading = false;
        state.error = action.payload;
      })

      // Group permissions
      .addCase(fetchGroupPermissions.pending, (state) => {
        state.activeGroupPermissionsLoading = true;
      })
      .addCase(fetchGroupPermissions.fulfilled, (state, action) => {
        state.activeGroupPermissionsLoading = false;
        state.activeGroupId = action.payload.groupId;
        state.activeGroupPermissions = action.payload.rows;
      })
      .addCase(fetchGroupPermissions.rejected, (state, action) => {
        state.activeGroupPermissionsLoading = false;
        state.error = action.payload;
      })
      .addCase(saveGroupPermissions.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(saveGroupPermissions.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(saveGroupPermissions.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      // Assignable users
      .addCase(fetchAssignableUsers.pending, (state) => {
        state.assignableUsersLoading = true;
      })
      .addCase(fetchAssignableUsers.fulfilled, (state, action) => {
        state.assignableUsersLoading = false;
        state.assignableUsers = action.payload;
      })
      .addCase(fetchAssignableUsers.rejected, (state, action) => {
        state.assignableUsersLoading = false;
        state.error = action.payload;
      })
      .addCase(assignUserGroup.fulfilled, (state, action) => {
        const idx = state.assignableUsers.findIndex((u) => u.id === action.payload.userId);
        if (idx !== -1) state.assignableUsers[idx].group_id = action.payload.groupId;
      })
      .addCase(assignUserGroup.rejected, (state, action) => {
        state.error = action.payload;
      })

      // IP logs
      .addCase(fetchIpLogs.pending, (state) => {
        state.ipLogsLoading = true;
      })
      .addCase(fetchIpLogs.fulfilled, (state, action) => {
        state.ipLogsLoading = false;
        state.ipLogs = action.payload.rows;
        state.ipLogsTotal = action.payload.total;
      })
      .addCase(fetchIpLogs.rejected, (state, action) => {
        state.ipLogsLoading = false;
        state.error = action.payload;
      })

      // Settings
      .addCase(fetchSettings.pending, (state) => {
        state.settingsLoading = true;
      })
      .addCase(fetchSettings.fulfilled, (state, action) => {
        state.settingsLoading = false;
        state.settings = action.payload;
      })
      .addCase(fetchSettings.rejected, (state, action) => {
        state.settingsLoading = false;
        state.error = action.payload;
      })
      .addCase(updateSettings.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateSettings.fulfilled, (state, action) => {
        state.saving = false;
        state.settings = action.payload;
      })
      .addCase(updateSettings.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });
  },
});

export const { clearAccessControlError, toggleDraftPermission, setDraftPermissions } =
  accessControlSlice.actions;

export default accessControlSlice.reducer;
