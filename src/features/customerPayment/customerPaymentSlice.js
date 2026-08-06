import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchCustomerPaymentsRequest,
  fetchCustomerPaymentByIdRequest,
  createCustomerPaymentRequest,
  updateCustomerPaymentRequest,
  deleteCustomerPaymentRequest,
} from "./customerPaymentAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchCustomerPayments = createAsyncThunk(
  "customerPayments/fetchCustomerPayments",
  async (customerId, { rejectWithValue }) => {
    try {
      return await fetchCustomerPaymentsRequest(customerId);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load customer payments."));
    }
  }
);

export const fetchCustomerPaymentById = createAsyncThunk(
  "customerPayments/fetchCustomerPaymentById",
  async (id, { rejectWithValue }) => {
    try {
      return await fetchCustomerPaymentByIdRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load payment details."));
    }
  }
);

export const createCustomerPayment = createAsyncThunk(
  "customerPayments/createCustomerPayment",
  async (payload, { rejectWithValue }) => {
    try {
      return await createCustomerPaymentRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not save payment."));
    }
  }
);

export const updateCustomerPayment = createAsyncThunk(
  "customerPayments/updateCustomerPayment",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateCustomerPaymentRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update payment."));
    }
  }
);

export const deleteCustomerPayment = createAsyncThunk(
  "customerPayments/deleteCustomerPayment",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteCustomerPaymentRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete payment."));
    }
  }
);

const customerPaymentSlice = createSlice({
  name: "customerPayments",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearCustomerPaymentsError(state) {
      state.error = null;
    },
    clearCustomerPayments(state) {
      state.items = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomerPayments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCustomerPayments.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchCustomerPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createCustomerPayment.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createCustomerPayment.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createCustomerPayment.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateCustomerPayment.fulfilled, (state, action) => {
        const idx = state.items.findIndex((p) => p.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteCustomerPayment.fulfilled, (state, action) => {
        state.items = state.items.filter((p) => p.id !== action.payload);
      })
      .addCase(deleteCustomerPayment.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearCustomerPaymentsError, clearCustomerPayments } = customerPaymentSlice.actions;
export default customerPaymentSlice.reducer;