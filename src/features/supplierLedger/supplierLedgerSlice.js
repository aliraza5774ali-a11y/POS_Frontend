import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { fetchSupplierLedgerRequest } from "./supplierLedgerAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchSupplierLedger = createAsyncThunk(
  "supplierLedger/fetchSupplierLedger",
  async (supplierId, { rejectWithValue }) => {
    try {
      return await fetchSupplierLedgerRequest(supplierId);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load supplier ledger."));
    }
  }
);

const supplierLedgerSlice = createSlice({
  name: "supplierLedger",
  initialState: {
    ledger: [],
    closingBalance: 0,
    loading: false,
    error: null,
  },
  reducers: {
    clearSupplierLedger(state) {
      state.ledger = [];
      state.closingBalance = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSupplierLedger.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSupplierLedger.fulfilled, (state, action) => {
        state.loading = false;
        state.ledger = action.payload.ledger;
        state.closingBalance = action.payload.closingBalance;
      })
      .addCase(fetchSupplierLedger.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearSupplierLedger } = supplierLedgerSlice.actions;
export default supplierLedgerSlice.reducer;