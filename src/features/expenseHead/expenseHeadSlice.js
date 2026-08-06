import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchExpenseHeadsRequest,
  createExpenseHeadRequest,
  updateExpenseHeadRequest,
  deleteExpenseHeadRequest,
} from "./expenseHeadAPI";

// ---- Thunks ----

export const fetchExpenseHeads = createAsyncThunk(
  "expenseHead/fetch",
  async (params = {}, { rejectWithValue }) => {
    try {
      const result = await fetchExpenseHeadsRequest(params);
      return result; // { items, meta }
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to load expense heads."
      );
    }
  }
);

export const createExpenseHead = createAsyncThunk(
  "expenseHead/create",
  async (payload, { rejectWithValue }) => {
    try {
      const result = await createExpenseHeadRequest(payload);
      return result;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Unable to save expense head."
      );
    }
  }
);

export const updateExpenseHead = createAsyncThunk(
  "expenseHead/update",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const result = await updateExpenseHeadRequest(id, payload);
      return result;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Unable to update expense head."
      );
    }
  }
);

export const deleteExpenseHead = createAsyncThunk(
  "expenseHead/delete",
  async (id, { rejectWithValue }) => {
    try {
      await deleteExpenseHeadRequest(id);
      return id;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to delete expense head."
      );
    }
  }
);

// ---- Slice ----

const initialState = {
  heads: [],
  meta: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  },
  status: "idle", // idle | loading | succeeded | failed
  submitStatus: "idle",
  deleteStatus: "idle",
  error: null,
  filters: {
    page: 1,
    limit: 20,
    search: "",
    status: "",
  },
};

const expenseHeadSlice = createSlice({
  name: "expenseHead",
  initialState,
  reducers: {
    setExpenseHeadFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearExpenseHeadError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchExpenseHeads.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchExpenseHeads.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.heads = action.payload?.items || [];
        const meta = action.payload?.meta;
        if (meta) {
          state.meta = {
            page: meta.page?.page ?? 1,
            limit: meta.page?.limit ?? 20,
            total: meta.page?.total ?? 0,
            totalPages: meta.totalPages ?? 1,
          };
        }
      })
      .addCase(fetchExpenseHeads.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
        state.heads = [];
      })

      // Create
      .addCase(createExpenseHead.pending, (state) => {
        state.submitStatus = "loading";
        state.error = null;
      })
      .addCase(createExpenseHead.fulfilled, (state, action) => {
        state.submitStatus = "succeeded";
        if (action.payload) {
          state.heads.unshift(action.payload);
        }
      })
      .addCase(createExpenseHead.rejected, (state, action) => {
        state.submitStatus = "failed";
        state.error = action.payload || action.error.message;
      })

      // Update
      .addCase(updateExpenseHead.pending, (state) => {
        state.submitStatus = "loading";
        state.error = null;
      })
      .addCase(updateExpenseHead.fulfilled, (state, action) => {
        state.submitStatus = "succeeded";
        const updated = action.payload;
        if (updated) {
          const idx = state.heads.findIndex((h) => h.id === updated.id);
          if (idx !== -1) state.heads[idx] = updated;
        }
      })
      .addCase(updateExpenseHead.rejected, (state, action) => {
        state.submitStatus = "failed";
        state.error = action.payload || action.error.message;
      })

      // Delete
      .addCase(deleteExpenseHead.pending, (state) => {
        state.deleteStatus = "loading";
        state.error = null;
      })
      .addCase(deleteExpenseHead.fulfilled, (state, action) => {
        state.deleteStatus = "succeeded";
        state.heads = state.heads.filter((h) => h.id !== action.payload);
      })
      .addCase(deleteExpenseHead.rejected, (state, action) => {
        state.deleteStatus = "failed";
        state.error = action.payload || action.error.message;
      });
  },
});

export const { setExpenseHeadFilters, clearExpenseHeadError } =
  expenseHeadSlice.actions;

// ---- Selectors ----
export const selectExpenseHeads = (state) => state.expenseHead.heads;
export const selectExpenseHeadMeta = (state) => state.expenseHead.meta;
export const selectExpenseHeadStatus = (state) => state.expenseHead.status;
export const selectExpenseHeadSubmitStatus = (state) => state.expenseHead.submitStatus;
export const selectExpenseHeadDeleteStatus = (state) => state.expenseHead.deleteStatus;
export const selectExpenseHeadError = (state) => state.expenseHead.error;
export const selectExpenseHeadFilters = (state) => state.expenseHead.filters;

export default expenseHeadSlice.reducer;