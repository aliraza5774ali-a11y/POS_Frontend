import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchDaybookRequest } from "./daybookAPI";

export const fetchDaybook = createAsyncThunk(
  "daybook/fetch",
  async ({ from, to }, { rejectWithValue }) => {
    try {
      return await fetchDaybookRequest({ from, to });
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to load daybook");
    }
  }
);

const daybookSlice = createSlice({
  name: "daybook",
  initialState: {
    entries: [],
    totalCashIn: 0,
    totalCashOut: 0,
    netBalance: 0,
    loading: false,
    error: null,
  },
  reducers: {
    clearDaybookError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDaybook.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDaybook.fulfilled, (state, action) => {
        state.loading = false;
        state.entries = action.payload.entries;
        state.totalCashIn = action.payload.totalCashIn;
        state.totalCashOut = action.payload.totalCashOut;
        state.netBalance = action.payload.netBalance;
      })
      .addCase(fetchDaybook.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearDaybookError } = daybookSlice.actions;
export default daybookSlice.reducer;