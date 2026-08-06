import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosClient from "../../api/axiosClient";

const BASE_URL = "/purchase-returns";

export const fetchPurchaseReturns = createAsyncThunk(
  "purchaseReturn/fetchAll",
  async (params, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get(BASE_URL, { params });
      return res.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to fetch returns");
    }
  }
);

export const createPurchaseReturn = createAsyncThunk(
  "purchaseReturn/create",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post(BASE_URL, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to create return");
    }
  }
);

export const updatePurchaseReturn = createAsyncThunk(
  "purchaseReturn/update",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const res = await axiosClient.put(`${BASE_URL}/${id}`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to update return");
    }
  }
);

export const deletePurchaseReturn = createAsyncThunk(
  "purchaseReturn/delete",
  async (id, { rejectWithValue }) => {
    try {
      await axiosClient.delete(`${BASE_URL}/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to delete return");
    }
  }
);

const purchaseReturnSlice = createSlice({
  name: "purchaseReturn",
  initialState: {
    items: [],
    meta: { total: 0 },
    loading: false,
    saving: false,
    deletingId: null,
    error: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPurchaseReturns.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPurchaseReturns.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.meta = action.payload.meta || { total: action.payload.data.length };
      })
      .addCase(fetchPurchaseReturns.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(createPurchaseReturn.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createPurchaseReturn.fulfilled, (state, action) => {
        state.saving = false;
        state.items = [action.payload, ...state.items];
      })
      .addCase(createPurchaseReturn.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      .addCase(updatePurchaseReturn.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updatePurchaseReturn.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((r) => (r.id === action.payload.id ? action.payload : r));
      })
      .addCase(updatePurchaseReturn.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      .addCase(deletePurchaseReturn.pending, (state, action) => {
        state.deletingId = action.meta.arg;
      })
      .addCase(deletePurchaseReturn.fulfilled, (state, action) => {
        state.deletingId = null;
        state.items = state.items.filter((r) => r.id !== action.payload);
      })
      .addCase(deletePurchaseReturn.rejected, (state, action) => {
        state.deletingId = null;
        state.error = action.payload;
      });
  },
});

export const { clearError } = purchaseReturnSlice.actions;
export default purchaseReturnSlice.reducer;