import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchSalesRequest,
  fetchSalesSummaryRequest,
  fetchSaleByIdRequest,
  fetchNextReceiptNoRequest,
  createSaleRequest,
  updateSaleRequest,
  deleteSaleRequest,
} from "./saleAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

// Shared shape: converts the page's filter-state object into the query
// params the backend expects.
function toParams(filters = {}) {
  const params = { page: filters.page || 1 };
  if (filters.search) params.search = filters.search;
  if (filters.customerId) params.customer_id = filters.customerId;
  if (filters.itemId) params.item_id = filters.itemId;
  if (filters.categoryId) params.category_id = filters.categoryId;
  if (filters.status) params.status = filters.status; // 'unpaid' | 'partially_paid' | 'paid' | 'credit'
  if (filters.fromDate) params.from_date = filters.fromDate;
  if (filters.toDate) params.to_date = filters.toDate;
  return params;
}

export const fetchSales = createAsyncThunk(
  "sales/fetchSales",
  async (filters = {}, { rejectWithValue }) => {
    try {
      return await fetchSalesRequest(toParams(filters)); // { data, meta }
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load sales."));
    }
  }
);

export const fetchSalesSummary = createAsyncThunk(
  "sales/fetchSalesSummary",
  async (filters = {}, { rejectWithValue }) => {
    try {
      return await fetchSalesSummaryRequest(toParams(filters));
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load sales summary."));
    }
  }
);

export const fetchSaleById = createAsyncThunk(
  "sales/fetchSaleById",
  async (id, { rejectWithValue }) => {
    try {
      return await fetchSaleByIdRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load invoice details."));
    }
  }
);

export const fetchNextReceiptNo = createAsyncThunk(
  "sales/fetchNextReceiptNo",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchNextReceiptNoRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not fetch next receipt number."));
    }
  }
);

export const createSale = createAsyncThunk(
  "sales/createSale",
  async (payload, { rejectWithValue }) => {
    try {
      return await createSaleRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not save invoice."));
    }
  }
);

export const updateSale = createAsyncThunk(
  "sales/updateSale",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateSaleRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update invoice."));
    }
  }
);

export const deleteSale = createAsyncThunk(
  "sales/deleteSale",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteSaleRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete invoice."));
    }
  }
);

const saleSlice = createSlice({
  name: "sales",
  initialState: {
    items: [],
    meta: null,          // { page, limit, total, totalPages }
    summary: null,        // { invoice_count, total_sub_total, total_payable, total_paid }
    summaryLoading: false,
    loading: false,
    saving: false,
    error: null,
    nextReceiptNo: "",
    selectedSale: null,
    selectedLoading: false,
  },
  reducers: {
    clearSalesError(state) {
      state.error = null;
    },
    clearSelectedSale(state) {
      state.selectedSale = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSales.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSales.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;   // ← was action.payload (the whole envelope)
        state.meta = action.payload.meta;
      })
      .addCase(fetchSales.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchSalesSummary.pending, (state) => {
        state.summaryLoading = true;
      })
      .addCase(fetchSalesSummary.fulfilled, (state, action) => {
        state.summaryLoading = false;
        state.summary = action.payload;
      })
      .addCase(fetchSalesSummary.rejected, (state, action) => {
        state.summaryLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchSaleById.pending, (state) => {
        state.selectedLoading = true;
      })
      .addCase(fetchSaleById.fulfilled, (state, action) => {
        state.selectedLoading = false;
        state.selectedSale = action.payload;
      })
      .addCase(fetchSaleById.rejected, (state, action) => {
        state.selectedLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchNextReceiptNo.fulfilled, (state, action) => {
        state.nextReceiptNo = action.payload;
      })
      .addCase(createSale.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createSale.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createSale.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateSale.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateSale.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex((s) => s.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateSale.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteSale.fulfilled, (state, action) => {
        state.items = state.items.filter((s) => s.id !== action.payload);
      })
      .addCase(deleteSale.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearSalesError, clearSelectedSale } = saleSlice.actions;
export default saleSlice.reducer;