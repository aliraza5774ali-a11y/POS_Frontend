
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchSuppliersRequest,
  fetchSupplierByIdRequest,
  createSupplierRequest,
  updateSupplierRequest,
  deleteSupplierRequest,
} from "./supplierAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchSuppliers = createAsyncThunk(
  "suppliers/fetchSuppliers",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchSuppliersRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load suppliers."));
    }
  }
);

export const fetchSupplierById = createAsyncThunk(
  "suppliers/fetchSupplierById",
  async (id, { rejectWithValue }) => {
    try {
      return await fetchSupplierByIdRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load supplier details."));
    }
  }
);

export const createSupplier = createAsyncThunk(
  "suppliers/createSupplier",
  async (payload, { rejectWithValue }) => {
    try {
      return await createSupplierRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not create supplier."));
    }
  }
);

export const updateSupplier = createAsyncThunk(
  "suppliers/updateSupplier",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateSupplierRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update supplier."));
    }
  }
);

export const deleteSupplier = createAsyncThunk(
  "suppliers/deleteSupplier",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteSupplierRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete supplier."));
    }
  }
);

const supplierSlice = createSlice({
  name: "suppliers",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
    selectedSupplier: null,
    selectedLoading: false,
  },
  reducers: {
    clearSuppliersError(state) {
      state.error = null;
    },
    clearSelectedSupplier(state) {
      state.selectedSupplier = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSuppliers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSuppliers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchSuppliers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchSupplierById.pending, (state) => {
        state.selectedLoading = true;
      })
      .addCase(fetchSupplierById.fulfilled, (state, action) => {
        state.selectedLoading = false;
        state.selectedSupplier = action.payload;
      })
      .addCase(fetchSupplierById.rejected, (state, action) => {
        state.selectedLoading = false;
        state.error = action.payload;
      })
      .addCase(createSupplier.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createSupplier.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createSupplier.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateSupplier.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateSupplier.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex((s) => s.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateSupplier.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteSupplier.fulfilled, (state, action) => {
        state.items = state.items.filter((s) => s.id !== action.payload);
      })
      .addCase(deleteSupplier.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearSuppliersError, clearSelectedSupplier } = supplierSlice.actions;
export default supplierSlice.reducer;