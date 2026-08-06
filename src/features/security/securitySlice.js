import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchModulesRequest,
  createModuleRequest,
  fetchResourcesRequest,
  createResourceRequest,
  fetchActionsRequest,
  createActionRequest,
  fetchPermissionsRequest,
  fetchGroupPermissionsRequest,
  setGroupPermissionsRequest,
} from "./securityAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

// ── Thunks ──────────────────────────────────────────────────────────────
export const fetchModules = createAsyncThunk("security/fetchModules", async (_, { rejectWithValue }) => {
  try {
    return await fetchModulesRequest();
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, "Could not load modules."));
  }
});

export const createModule = createAsyncThunk("security/createModule", async (payload, { rejectWithValue }) => {
  try {
    return await createModuleRequest(payload);
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, "Could not create module."));
  }
});

export const fetchResources = createAsyncThunk("security/fetchResources", async (_, { rejectWithValue }) => {
  try {
    return await fetchResourcesRequest();
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, "Could not load resources."));
  }
});

export const createResource = createAsyncThunk("security/createResource", async (payload, { rejectWithValue }) => {
  try {
    return await createResourceRequest(payload);
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, "Could not create resource."));
  }
});

export const fetchActions = createAsyncThunk("security/fetchActions", async (_, { rejectWithValue }) => {
  try {
    return await fetchActionsRequest();
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, "Could not load actions."));
  }
});

export const createAction = createAsyncThunk("security/createAction", async (payload, { rejectWithValue }) => {
  try {
    return await createActionRequest(payload);
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, "Could not create action."));
  }
});

export const fetchPermissions = createAsyncThunk("security/fetchPermissions", async (_, { rejectWithValue }) => {
  try {
    return await fetchPermissionsRequest();
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, "Could not load permissions."));
  }
});

export const fetchGroupPermissions = createAsyncThunk(
  "security/fetchGroupPermissions",
  async (groupId, { rejectWithValue }) => {
    try {
      const permissionIds = await fetchGroupPermissionsRequest(groupId);
      return { groupId, permissionIds };
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load this group's rights."));
    }
  }
);

export const saveGroupPermissions = createAsyncThunk(
  "security/saveGroupPermissions",
  async ({ groupId, permissionIds }, { rejectWithValue }) => {
    try {
      const saved = await setGroupPermissionsRequest(groupId, permissionIds);
      return { groupId, permissionIds: saved };
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not save rights for this group."));
    }
  }
);

// ── Slice ──────────────────────────────────────────────────────────────
const securitySlice = createSlice({
  name: "security",
  initialState: {
    modules: [],
    resources: [],
    actions: [],
    permissions: [],
    loading: false,
    error: null,
    saving: false,
    // Assign-rights screen state, keyed by the group currently being edited.
    activeGroupId: null,
    activeGroupPermissionIds: [],
    activeGroupLoading: false,
  },
  reducers: {
    clearSecurityError(state) {
      state.error = null;
    },
    setActiveGroupId(state, action) {
      state.activeGroupId = action.payload;
      state.activeGroupPermissionIds = [];
    },
    toggleDraftPermission(state, action) {
      const id = action.payload;
      const idx = state.activeGroupPermissionIds.indexOf(id);
      if (idx === -1) state.activeGroupPermissionIds.push(id);
      else state.activeGroupPermissionIds.splice(idx, 1);
    },
    setDraftPermissions(state, action) {
      state.activeGroupPermissionIds = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchModules.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchModules.fulfilled, (state, action) => {
        state.loading = false;
        state.modules = action.payload;
      })
      .addCase(fetchModules.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createModule.fulfilled, (state, action) => {
        state.modules.push(action.payload);
      })
      .addCase(createModule.rejected, (state, action) => {
        state.error = action.payload;
      })

      .addCase(fetchResources.fulfilled, (state, action) => {
        state.resources = action.payload;
      })
      .addCase(fetchResources.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(createResource.fulfilled, (state, action) => {
        state.resources.push(action.payload);
      })
      .addCase(createResource.rejected, (state, action) => {
        state.error = action.payload;
      })

      .addCase(fetchActions.fulfilled, (state, action) => {
        state.actions = action.payload;
      })
      .addCase(fetchActions.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(createAction.fulfilled, (state, action) => {
        state.actions.push(action.payload);
      })
      .addCase(createAction.rejected, (state, action) => {
        state.error = action.payload;
      })

      .addCase(fetchPermissions.fulfilled, (state, action) => {
        state.permissions = action.payload;
      })
      .addCase(fetchPermissions.rejected, (state, action) => {
        state.error = action.payload;
      })

      .addCase(fetchGroupPermissions.pending, (state) => {
        state.activeGroupLoading = true;
      })
      .addCase(fetchGroupPermissions.fulfilled, (state, action) => {
        state.activeGroupLoading = false;
        state.activeGroupId = action.payload.groupId;
        state.activeGroupPermissionIds = action.payload.permissionIds;
      })
      .addCase(fetchGroupPermissions.rejected, (state, action) => {
        state.activeGroupLoading = false;
        state.error = action.payload;
      })

      .addCase(saveGroupPermissions.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(saveGroupPermissions.fulfilled, (state, action) => {
        state.saving = false;
        state.activeGroupPermissionIds = action.payload.permissionIds;
      })
      .addCase(saveGroupPermissions.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });
  },
});

export const { clearSecurityError, setActiveGroupId, toggleDraftPermission, setDraftPermissions } =
  securitySlice.actions;

export default securitySlice.reducer;
