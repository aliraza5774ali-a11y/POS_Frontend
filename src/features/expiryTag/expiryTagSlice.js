import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosClient from "../../api/axiosClient";

const initialState = {
  items: [],
  meta: null,
  status: "idle", // idle | loading | succeeded | failed
  error: null,
  actionStatus: "idle", // for create/update/delete
  actionError: null,
};

// GET /expiry-tags
export const fetchExpiryTags = createAsyncThunk(
  "expiryTags/fetchExpiryTags",
  async (params = {}, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get("/expiry-tags", { params });
      return res.data; // { success, message, data, meta }
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to fetch expiry tags."
      );
    }
  }
);

// POST /expiry-tags
export const createExpiryTag = createAsyncThunk(
  "expiryTags/createExpiryTag",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post("/expiry-tags", payload);
      return res.data?.data;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to create expiry tag."
      );
    }
  }
);

// PUT /expiry-tags/:id
export const updateExpiryTag = createAsyncThunk(
  "expiryTags/updateExpiryTag",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const res = await axiosClient.put(`/expiry-tags/${id}`, payload);
      return res.data?.data;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to update expiry tag."
      );
    }
  }
);

// DELETE /expiry-tags/:id
export const deleteExpiryTag = createAsyncThunk(
  "expiryTags/deleteExpiryTag",
  async (id, { rejectWithValue }) => {
    try {
      await axiosClient.delete(`/expiry-tags/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to delete expiry tag."
      );
    }
  }
);

const expiryTagSlice = createSlice({
  name: "expiryTags",
  initialState,
  reducers: {
    resetActionStatus(state) {
      state.actionStatus = "idle";
      state.actionError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchExpiryTags.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchExpiryTags.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload?.data ?? [];
        state.meta = action.payload?.meta ?? null;
      })
      .addCase(fetchExpiryTags.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
      })

      // create
      .addCase(createExpiryTag.pending, (state) => {
        state.actionStatus = "loading";
        state.actionError = null;
      })
      .addCase(createExpiryTag.fulfilled, (state, action) => {
        state.actionStatus = "succeeded";
        if (action.payload) {
          state.items = [action.payload, ...state.items];
        }
      })
      .addCase(createExpiryTag.rejected, (state, action) => {
        state.actionStatus = "failed";
        state.actionError = action.payload || action.error.message;
      })

      // update
      .addCase(updateExpiryTag.pending, (state) => {
        state.actionStatus = "loading";
        state.actionError = null;
      })
      .addCase(updateExpiryTag.fulfilled, (state, action) => {
        state.actionStatus = "succeeded";
        const updated = action.payload;
        if (updated) {
          state.items = state.items.map((t) =>
            t.id === updated.id ? { ...t, ...updated } : t
          );
        }
      })
      .addCase(updateExpiryTag.rejected, (state, action) => {
        state.actionStatus = "failed";
        state.actionError = action.payload || action.error.message;
      })

      // delete
      .addCase(deleteExpiryTag.pending, (state) => {
        state.actionStatus = "loading";
        state.actionError = null;
      })
      .addCase(deleteExpiryTag.fulfilled, (state, action) => {
        state.actionStatus = "succeeded";
        state.items = state.items.filter((t) => t.id !== action.payload);
      })
      .addCase(deleteExpiryTag.rejected, (state, action) => {
        state.actionStatus = "failed";
        state.actionError = action.payload || action.error.message;
      });
  },
});

export const { resetActionStatus } = expiryTagSlice.actions;
export default expiryTagSlice.reducer;