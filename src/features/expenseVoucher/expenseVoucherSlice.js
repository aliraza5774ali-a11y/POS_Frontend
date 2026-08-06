import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchExpenseVouchersRequest,
  fetchExpenseHeadsRequest,
  createExpenseVoucherRequest,
  updateExpenseVoucherRequest,
  deleteExpenseVoucherRequest,
} from "./expenseVoucherAPI";

// ---- Thunks ----

export const fetchExpenseVouchers = createAsyncThunk(
  "expenseVoucher/fetchVouchers",
  async (filters = {}, { rejectWithValue }) => {
    try {
      const result = await fetchExpenseVouchersRequest(filters);
      return result; // array of vouchers
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to load expense vouchers."
      );
    }
  }
);

export const fetchExpenseHeadsForVoucher = createAsyncThunk(
  "expenseVoucher/fetchHeads",
  async (_, { rejectWithValue }) => {
    try {
      const result = await fetchExpenseHeadsRequest();
      return result; // array of expense heads
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to load expense heads."
      );
    }
  }
);

export const createExpenseVoucher = createAsyncThunk(
  "expenseVoucher/create",
  async (payload, { rejectWithValue }) => {
    try {
      const result = await createExpenseVoucherRequest(payload);
      return result;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Unable to record voucher."
      );
    }
  }
);

export const updateExpenseVoucher = createAsyncThunk(
  "expenseVoucher/update",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const result = await updateExpenseVoucherRequest(id, payload);
      return result;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Unable to update voucher."
      );
    }
  }
);

export const deleteExpenseVoucher = createAsyncThunk(
  "expenseVoucher/delete",
  async (id, { rejectWithValue }) => {
    try {
      await deleteExpenseVoucherRequest(id);
      return id;
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to delete voucher."
      );
    }
  }
);

// ---- Slice ----

const initialState = {
  vouchers: [],
  heads: [],
  status: "idle", // vouchers list status: idle | loading | succeeded | failed
  headsStatus: "idle",
  submitStatus: "idle", // create/update status
  deleteStatus: "idle",
  error: null,
  filters: {
    from: "",
    to: "",
    headId: "",
    businessUnitId: "",
  },
};

const expenseVoucherSlice = createSlice({
  name: "expenseVoucher",
  initialState,
  reducers: {
    setExpenseVoucherFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearExpenseVoucherError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch vouchers
      .addCase(fetchExpenseVouchers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchExpenseVouchers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.vouchers = action.payload || [];
      })
      .addCase(fetchExpenseVouchers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
        state.vouchers = [];
      })

      // Fetch heads (for the dropdown)
      .addCase(fetchExpenseHeadsForVoucher.pending, (state) => {
        state.headsStatus = "loading";
      })
      .addCase(fetchExpenseHeadsForVoucher.fulfilled, (state, action) => {
        state.headsStatus = "succeeded";
        state.heads = action.payload || [];
      })
      .addCase(fetchExpenseHeadsForVoucher.rejected, (state, action) => {
        state.headsStatus = "failed";
        state.error = action.payload || action.error.message;
      })

      // Create
      .addCase(createExpenseVoucher.pending, (state) => {
        state.submitStatus = "loading";
        state.error = null;
      })
      .addCase(createExpenseVoucher.fulfilled, (state, action) => {
        state.submitStatus = "succeeded";
        if (action.payload) {
          state.vouchers.unshift(action.payload);
        }
      })
      .addCase(createExpenseVoucher.rejected, (state, action) => {
        state.submitStatus = "failed";
        state.error = action.payload || action.error.message;
      })

      // Update
      .addCase(updateExpenseVoucher.pending, (state) => {
        state.submitStatus = "loading";
        state.error = null;
      })
      .addCase(updateExpenseVoucher.fulfilled, (state, action) => {
        state.submitStatus = "succeeded";
        const updated = action.payload;
        if (updated) {
          const idx = state.vouchers.findIndex((v) => v.id === updated.id);
          if (idx !== -1) state.vouchers[idx] = updated;
        }
      })
      .addCase(updateExpenseVoucher.rejected, (state, action) => {
        state.submitStatus = "failed";
        state.error = action.payload || action.error.message;
      })

      // Delete
      .addCase(deleteExpenseVoucher.pending, (state) => {
        state.deleteStatus = "loading";
        state.error = null;
      })
      .addCase(deleteExpenseVoucher.fulfilled, (state, action) => {
        state.deleteStatus = "succeeded";
        state.vouchers = state.vouchers.filter((v) => v.id !== action.payload);
      })
      .addCase(deleteExpenseVoucher.rejected, (state, action) => {
        state.deleteStatus = "failed";
        state.error = action.payload || action.error.message;
      });
  },
});

export const { setExpenseVoucherFilters, clearExpenseVoucherError } =
  expenseVoucherSlice.actions;

// ---- Selectors ----
export const selectExpenseVouchers = (state) => state.expenseVoucher.vouchers;
export const selectExpenseVoucherHeads = (state) => state.expenseVoucher.heads;
export const selectExpenseVoucherStatus = (state) => state.expenseVoucher.status;
export const selectExpenseVoucherHeadsStatus = (state) => state.expenseVoucher.headsStatus;
export const selectExpenseVoucherSubmitStatus = (state) => state.expenseVoucher.submitStatus;
export const selectExpenseVoucherDeleteStatus = (state) => state.expenseVoucher.deleteStatus;
export const selectExpenseVoucherError = (state) => state.expenseVoucher.error;
export const selectExpenseVoucherFilters = (state) => state.expenseVoucher.filters;

export default expenseVoucherSlice.reducer;