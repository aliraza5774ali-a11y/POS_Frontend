import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { fetchCustomerLedgerRequest, fetchSupplierLedgerRequest } from "./customerLedgerAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchCustomerLedger = createAsyncThunk(
  "ledger/fetchCustomerLedger",
  async (customerId, { rejectWithValue }) => {
    try {
      return await fetchCustomerLedgerRequest(customerId);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load customer ledger."));
    }
  }
);

export const fetchSupplierLedger = createAsyncThunk(
  "ledger/fetchSupplierLedger",
  async (supplierId, { rejectWithValue }) => {
    try {
      return await fetchSupplierLedgerRequest(supplierId);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load supplier ledger."));
    }
  }
);

const ledgerSlice = createSlice({
  name: "ledger",
  initialState: { ledger: [], closingBalance: 0, loading: false, error: null },
  reducers: {
    clearLedger(state) {
      state.ledger = [];
      state.closingBalance = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomerLedger.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCustomerLedger.fulfilled, (state, action) => {
        state.loading = false;
        state.ledger = action.payload.ledger;
        state.closingBalance = action.payload.closingBalance;
      })
      .addCase(fetchCustomerLedger.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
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

export const { clearLedger } = ledgerSlice.actions;
export default ledgerSlice.reducer;