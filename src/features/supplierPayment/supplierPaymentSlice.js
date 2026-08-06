import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchSupplierPaymentsRequest,
  fetchSupplierPaymentByIdRequest,
  createSupplierPaymentRequest,
  updateSupplierPaymentRequest,
  deleteSupplierPaymentRequest,
} from "./supplierPaymentAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchSupplierPayments = createAsyncThunk(
  "supplierPayments/fetchSupplierPayments",
  async (supplierId, { rejectWithValue }) => {
    try {
      return await fetchSupplierPaymentsRequest(supplierId);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load supplier payments."));
    }
  }
);

export const fetchSupplierPaymentById = createAsyncThunk(
  "supplierPayments/fetchSupplierPaymentById",
  async (id, { rejectWithValue }) => {
    try {
      return await fetchSupplierPaymentByIdRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load payment details."));
    }
  }
);

export const createSupplierPayment = createAsyncThunk(
  "supplierPayments/createSupplierPayment",
  async (payload, { rejectWithValue }) => {
    try {
      return await createSupplierPaymentRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not save payment."));
    }
  }
);

export const updateSupplierPayment = createAsyncThunk(
  "supplierPayments/updateSupplierPayment",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateSupplierPaymentRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update payment."));
    }
  }
);

export const deleteSupplierPayment = createAsyncThunk(
  "supplierPayments/deleteSupplierPayment",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteSupplierPaymentRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete payment."));
    }
  }
);

const supplierPaymentSlice = createSlice({
  name: "supplierPayments",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearSupplierPaymentsError(state) {
      state.error = null;
    },
    clearSupplierPayments(state) {
      state.items = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSupplierPayments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSupplierPayments.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchSupplierPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createSupplierPayment.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createSupplierPayment.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createSupplierPayment.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateSupplierPayment.fulfilled, (state, action) => {
        const idx = state.items.findIndex((p) => p.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteSupplierPayment.fulfilled, (state, action) => {
        state.items = state.items.filter((p) => p.id !== action.payload);
      })
      .addCase(deleteSupplierPayment.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearSupplierPaymentsError, clearSupplierPayments } = supplierPaymentSlice.actions;
export default supplierPaymentSlice.reducer;