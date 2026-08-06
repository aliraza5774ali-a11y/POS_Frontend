import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchPaymentsByBookingRequest,
  createPaymentRequest,
  fetchAllBookingPaymentsRequest,
} from "./bookingPaymentAPi";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchPaymentsByBooking = createAsyncThunk(
  "payments/fetchPaymentsByBooking",
  async (bookingId, { rejectWithValue }) => {
    try {
      return await fetchPaymentsByBookingRequest(bookingId);
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Could not load payments."),
      );
    }
  },
);

export const createPayment = createAsyncThunk(
  "payments/createPayment",
  async (payload, { rejectWithValue }) => {
    try {
      return await createPaymentRequest(payload);
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Could not save payment."),
      );
    }
  },
);

export const fetchAllBookingPayments = createAsyncThunk(
  "payments/fetchAllBookingPayments",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchAllBookingPaymentsRequest();
    } catch (error) {
      return rejectWithValue(
        extractErrorMessage(error, "Could not load booking payments."),
      );
    }
  },
);

const paymentSlice = createSlice({
  name: "payments",
  initialState: { items: [], loading: false, saving: false, error: null },
  reducers: {
    clearPaymentsError(state) {
      state.error = null;
    },
    clearPayments(state) {
      state.items = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPaymentsByBooking.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPaymentsByBooking.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchPaymentsByBooking.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createPayment.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createPayment.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createPayment.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(fetchAllBookingPayments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllBookingPayments.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchAllBookingPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearPaymentsError, clearPayments } = paymentSlice.actions;
export default paymentSlice.reducer;
