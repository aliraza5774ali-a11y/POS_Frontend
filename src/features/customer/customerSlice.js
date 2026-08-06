import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchCustomersRequest,
  fetchCustomerByIdRequest,
  createCustomerRequest,
  updateCustomerRequest,
  deleteCustomerRequest,
} from "./customerAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchCustomers = createAsyncThunk(
  "customers/fetchCustomers",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchCustomersRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load customers."));
    }
  }
);

export const fetchCustomerById = createAsyncThunk(
  "customers/fetchCustomerById",
  async (id, { rejectWithValue }) => {
    try {
      return await fetchCustomerByIdRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load customer details."));
    }
  }
);

export const createCustomer = createAsyncThunk(
  "customers/createCustomer",
  async (payload, { rejectWithValue }) => {
    try {
      return await createCustomerRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not create customer."));
    }
  }
);

export const updateCustomer = createAsyncThunk(
  "customers/updateCustomer",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateCustomerRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update customer."));
    }
  }
);

export const deleteCustomer = createAsyncThunk(
  "customers/deleteCustomer",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteCustomerRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete customer."));
    }
  }
);

const customerSlice = createSlice({
  name: "customers",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
    selectedCustomer: null,
    selectedLoading: false,
  },
  reducers: {
    clearCustomersError(state) {
      state.error = null;
    },
    clearSelectedCustomer(state) {
      state.selectedCustomer = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomerById.pending, (state) => {
        state.selectedLoading = true;
      })
      .addCase(fetchCustomerById.fulfilled, (state, action) => {
        state.selectedLoading = false;
        state.selectedCustomer = action.payload;
      })
      .addCase(fetchCustomerById.rejected, (state, action) => {
        state.selectedLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchCustomers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createCustomer.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createCustomer.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createCustomer.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateCustomer.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateCustomer.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex((c) => c.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateCustomer.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteCustomer.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c.id !== action.payload);
      })
      .addCase(deleteCustomer.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearCustomersError, clearSelectedCustomer } = customerSlice.actions;
export default customerSlice.reducer;