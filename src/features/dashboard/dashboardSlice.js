import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchDashboardRequest } from "./dashboardAPI";

export const fetchDashboard = createAsyncThunk(
  "dashboard/fetch",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await fetchDashboardRequest(params);
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to load dashboard");
    }
  }
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState: {
    stats: { totalCustomers: 0, totalProducts: 0, totalStaff: 0, totalSales: 0, totalBookings: 0 },
    salesChartData: [],
    orderStatus: { pending: 0, completed: 0, rejected: 0 },
    recentBookings: [],
    recentSales: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearDashboardError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        state.loading = false;
        Object.assign(state, action.payload);
      })
      .addCase(fetchDashboard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearDashboardError } = dashboardSlice.actions;
export default dashboardSlice.reducer;