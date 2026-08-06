import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { fetchExpenseReportRequest } from "./expenseReportAPI";

/**
 * Thunk: GET /expense-reports
 * Resolves with { rows, summary } as returned by fetchExpenseReportRequest.
 */
export const fetchExpenseReport = createAsyncThunk(
  "expenseReport/fetch",
  async (filters = {}, { rejectWithValue }) => {
    try {
      const result = await fetchExpenseReportRequest(filters);
      return result; // { rows, summary }
    } catch (err) {
      return rejectWithValue(
        err?.response?.data?.message || "Failed to load expense report."
      );
    }
  }
);

const initialState = {
  rows: [],
  summary: null,
  status: "idle", // "idle" | "loading" | "succeeded" | "failed"
  error: null,
  filters: {
    from: "",
    to: "",
    businessUnitId: "",
    headId: "",
    paymentMethod: "",
  },
};

const expenseReportSlice = createSlice({
  name: "expenseReport",
  initialState,
  reducers: {
    setExpenseReportFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearExpenseReport(state) {
      state.rows = [];
      state.summary = null;
      state.status = "idle";
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchExpenseReport.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchExpenseReport.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.rows = action.payload?.rows || [];
        state.summary = action.payload?.summary || null;
      })
      .addCase(fetchExpenseReport.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
        state.rows = [];
        state.summary = null;
      });
  },
});

export const { setExpenseReportFilters, clearExpenseReport } =
  expenseReportSlice.actions;

// Selectors
export const selectExpenseReportRows = (state) => state.expenseReport.rows;
export const selectExpenseReportSummary = (state) => state.expenseReport.summary;
export const selectExpenseReportStatus = (state) => state.expenseReport.status;
export const selectExpenseReportError = (state) => state.expenseReport.error;
export const selectExpenseReportFilters = (state) => state.expenseReport.filters;

export default expenseReportSlice.reducer;