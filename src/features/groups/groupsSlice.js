import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchGroupsRequest,
  createGroupRequest,
  updateGroupRequest,
  deleteGroupRequest,
  setGroupUsersRequest,
} from "./groupsAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchGroups = createAsyncThunk(
  "groups/fetchGroups",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchGroupsRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load groups."));
    }
  }
);

export const createGroup = createAsyncThunk(
  "groups/createGroup",
  async (payload, { rejectWithValue }) => {
    try {
      return await createGroupRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not create group."));
    }
  }
);

export const updateGroup = createAsyncThunk(
  "groups/updateGroup",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateGroupRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update group."));
    }
  }
);

export const deleteGroup = createAsyncThunk(
  "groups/deleteGroup",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteGroupRequest(id);
    } catch (error) {
      // backend returns 409 when the group still has members
      return rejectWithValue(extractErrorMessage(error, "Could not delete group."));
    }
  }
);

export const setGroupUsers = createAsyncThunk(
  "groups/setGroupUsers",
  async (payload, { rejectWithValue }) => {
    try {
      return await setGroupUsersRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update group members."));
    }
  }
);

const groupsSlice = createSlice({
  name: "groups",
  initialState: {
    items: [],
    loading: false,
    error: null,
    saving: false,
  },
  reducers: {
    clearGroupsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGroups.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGroups.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchGroups.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createGroup.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createGroup.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createGroup.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateGroup.fulfilled, (state, action) => {
        const idx = state.items.findIndex((g) => g.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateGroup.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteGroup.fulfilled, (state, action) => {
        state.items = state.items.filter((g) => g.id !== action.payload);
      })
      .addCase(deleteGroup.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(setGroupUsers.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(setGroupUsers.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex((g) => g.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(setGroupUsers.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });
  },
});

export const { clearGroupsError } = groupsSlice.actions;
export default groupsSlice.reducer;