import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchBookingsRequest,
  fetchBookingByIdRequest,
  createBookingRequest,
  updateBookingRequest,
  deleteBookingRequest,
   completeBookingRequest,
  rejectBookingRequest,
} from "./bookingAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchBookings = createAsyncThunk(
  "bookings/fetchBookings",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchBookingsRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load bookings."));
    }
  }
);

export const fetchBookingById = createAsyncThunk(
  "bookings/fetchBookingById",
  async (id, { rejectWithValue }) => {
    try {
      return await fetchBookingByIdRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load booking details."));
    }
  }
);

export const createBooking = createAsyncThunk(
  "bookings/createBooking",
  async (payload, { rejectWithValue }) => {
    try {
      return await createBookingRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not save booking."));
    }
  }
);

export const completeBooking = createAsyncThunk(
  "bookings/completeBooking",
  async (id, { rejectWithValue }) => {
    try {
      return await completeBookingRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not complete booking."));
    }
  }
);

export const rejectBooking = createAsyncThunk(
  "bookings/rejectBooking",
  async (id, { rejectWithValue }) => {
    try {
      return await rejectBookingRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not reject booking."));
    }
  }
);

export const updateBooking = createAsyncThunk(
  "bookings/updateBooking",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateBookingRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update booking."));
    }
  }
);

export const deleteBooking = createAsyncThunk(
  "bookings/deleteBooking",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteBookingRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete booking."));
    }
  }
);

const bookingSlice = createSlice({
  name: "bookings",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
    selectedBooking: null,
    selectedLoading: false,
  },
  reducers: {
    clearBookingsError(state) {
      state.error = null;
    },
    clearSelectedBooking(state) {
      state.selectedBooking = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchBookingById.pending, (state) => {
        state.selectedLoading = true;
      })
      .addCase(fetchBookingById.fulfilled, (state, action) => {
        state.selectedLoading = false;
        state.selectedBooking = action.payload;
      })
      .addCase(fetchBookingById.rejected, (state, action) => {
        state.selectedLoading = false;
        state.error = action.payload;
      })
      .addCase(createBooking.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createBooking.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createBooking.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateBooking.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(completeBooking.fulfilled, (state, action) => {
  const idx = state.items.findIndex((b) => b.id === action.payload.id);
  if (idx !== -1) state.items[idx] = action.payload;
})
.addCase(rejectBooking.fulfilled, (state, action) => {
  const idx = state.items.findIndex((b) => b.id === action.payload.id);
  if (idx !== -1) state.items[idx] = action.payload;
})
      .addCase(updateBooking.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex((b) => b.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateBooking.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteBooking.fulfilled, (state, action) => {
        state.items = state.items.filter((b) => b.id !== action.payload);
      })
      .addCase(deleteBooking.rejected, (state, action) => {
        state.error = action.payload;
      });
      
  },
});

export const { clearBookingsError, clearSelectedBooking } = bookingSlice.actions;
export default bookingSlice.reducer;