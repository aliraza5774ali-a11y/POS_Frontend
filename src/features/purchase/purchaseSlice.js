import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getPurchases,
  getPurchaseById,
  createPurchase as createPurchaseAPI,
  updatePurchase as updatePurchaseAPI,
  deletePurchase as deletePurchaseAPI,
} from "./purchaseAPI";

// ── Thunks ──────────────────────────────────────────────────────────────

export const fetchPurchases = createAsyncThunk(
  "purchases/fetchPurchases",
  async (filters = {}, { rejectWithValue }) => {
    try {
      const params = { page: filters.page || 1 };
      if (filters.supplierId) params.supplier_id = filters.supplierId;
      if (filters.itemId) params.item_id = filters.itemId;
      if (filters.fromDate) params.from_date = filters.fromDate;
      if (filters.toDate) params.to_date = filters.toDate;

      const res = await getPurchases(params); // from ./purchaseAPI
      return res.data; // { success, message, data, meta }
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to load purchases");
    }
  }
);

// Fetches a single purchase (with its line items) for editing.
// If your backend does not expose GET /purchases/:id yet, this thunk
// will need a matching endpoint before "Edit" can prefill item rows.
export const fetchPurchaseById = createAsyncThunk(
  "purchase/fetchPurchaseById",
  async (id, { rejectWithValue }) => {
    try {
      const res = await getPurchaseById(id);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to fetch purchase");
    }
  }
);

export const createPurchase = createAsyncThunk(
  "purchase/createPurchase",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await createPurchaseAPI(payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to create purchase");
    }
  }
);

export const updatePurchase = createAsyncThunk(
  "purchase/updatePurchase",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const res = await updatePurchaseAPI(id, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to update purchase");
    }
  }
);

export const deletePurchase = createAsyncThunk(
  "purchase/deletePurchase",
  async (id, { rejectWithValue }) => {
    try {
      await deletePurchaseAPI(id);
      return id;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to delete purchase");
    }
  }
);

// ── Slice ───────────────────────────────────────────────────────────────

const purchaseSlice = createSlice({
  name: "purchase",
  initialState: {
    items: [],
    meta: null,          // ← new: { page, limit, total, totalPages }
    activePurchase: null,
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearActivePurchase: (state) => {
      state.activePurchase = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPurchases.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPurchases.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;   // ← was action.payload
        state.meta = action.payload.meta;    // ← new
      })
      .addCase(fetchPurchases.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // fetch one (for edit)
      .addCase(fetchPurchaseById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPurchaseById.fulfilled, (state, action) => {
        state.loading = false;
        state.activePurchase = action.payload;
      })
      .addCase(fetchPurchaseById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // create
      .addCase(createPurchase.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createPurchase.fulfilled, (state, action) => {
        state.saving = false;
        state.items = [action.payload, ...state.items];
      })
      .addCase(createPurchase.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      // update
      .addCase(updatePurchase.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updatePurchase.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((p) => (p.id === action.payload.id ? action.payload : p));
      })
      .addCase(updatePurchase.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      // delete
      .addCase(deletePurchase.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deletePurchase.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((p) => p.id !== action.payload);
      })
      .addCase(deletePurchase.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, clearActivePurchase } = purchaseSlice.actions;
export default purchaseSlice.reducer;