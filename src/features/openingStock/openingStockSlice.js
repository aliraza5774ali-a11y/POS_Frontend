import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchOpeningStocksRequest,
  fetchOpeningStockByIdRequest,
  createOpeningStockRequest,
  deleteOpeningStockRequest,
  fetchBusinessUnitsRequest,
  fetchUnitsRequest,
  fetchItemStockByBranchRequest
} from "./openingStockAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchOpeningStocks = createAsyncThunk(
  "openingStock/fetchOpeningStocks",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await fetchOpeningStocksRequest(params);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load opening stock snapshots."));
    }
  }
);

export const fetchOpeningStockById = createAsyncThunk(
  "openingStock/fetchOpeningStockById",
  async (id, { rejectWithValue }) => {
    try {
      return await fetchOpeningStockByIdRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load snapshot details."));
    }
  }
);

export const createOpeningStock = createAsyncThunk(
  "openingStock/createOpeningStock",
  async (payload, { rejectWithValue }) => {
    try {
      return await createOpeningStockRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not save opening stock snapshot."));
    }
  }
);

export const fetchItemStockByBranch = createAsyncThunk(
  "openingStock/fetchItemStockByBranch",
  async (business_unit_id, { rejectWithValue }) => {
    try {
      return await fetchItemStockByBranchRequest(business_unit_id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load items for this branch."));
    }
  }
);
export const deleteOpeningStock = createAsyncThunk(
  "openingStock/deleteOpeningStock",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteOpeningStockRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete snapshot."));
    }
  }
);

export const fetchBusinessUnits = createAsyncThunk(
  "openingStock/fetchBusinessUnits",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchBusinessUnitsRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load business units."));
    }
  }
);

export const fetchUnits = createAsyncThunk(
  "openingStock/fetchUnits",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchUnitsRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load units."));
    }
  }
);

const openingStockSlice = createSlice({
  name: "openingStock",
  initialState: {
    items: [],
    meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    loading: false,
    saving: false,
    deletingId: null,
    error: null,

    selected: null,
    selectedLoading: false,

    businessUnits: [],
    units: [],
  },
  reducers: {
    clearOpeningStockError(state) {
      state.error = null;
    },
    clearSelectedOpeningStock(state) {
      state.selected = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOpeningStocks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOpeningStocks.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        const meta = action.payload.meta;
        state.meta = {
          page: meta?.page?.page ?? meta?.page ?? 1,
          limit: meta?.page?.limit ?? meta?.limit ?? 20,
          total: meta?.page?.total ?? meta?.total ?? action.payload.data.length,
          totalPages: meta?.totalPages ?? 1,
        };
      })
      .addCase(fetchOpeningStocks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchOpeningStockById.pending, (state) => {
        state.selectedLoading = true;
      })
      .addCase(fetchOpeningStockById.fulfilled, (state, action) => {
        state.selectedLoading = false;
        state.selected = action.payload;
      })
      .addCase(fetchOpeningStockById.rejected, (state, action) => {
        state.selectedLoading = false;
        state.error = action.payload;
      })

      .addCase(createOpeningStock.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createOpeningStock.fulfilled, (state) => {
        state.saving = false;
        // list is refreshed by the component via fetchOpeningStocks(), so we
        // don't try to reconstruct the snapshot summary row locally here.
      })
      .addCase(createOpeningStock.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      .addCase(deleteOpeningStock.pending, (state, action) => {
        state.deletingId = action.meta.arg;
      })
      .addCase(deleteOpeningStock.fulfilled, (state, action) => {
        state.deletingId = null;
        state.items = state.items.filter((s) => s.id !== action.payload);
      })
      .addCase(deleteOpeningStock.rejected, (state, action) => {
        state.deletingId = null;
        state.error = action.payload;
      })
   .addCase(fetchItemStockByBranch.pending, (state) => {
       state.itemStockByBranchLoading = true;
     })
     .addCase(fetchItemStockByBranch.fulfilled, (state, action) => {
       state.itemStockByBranchLoading = false;
       state.itemStockByBranch = action.payload;
     })
     .addCase(fetchItemStockByBranch.rejected, (state, action) => {
       state.itemStockByBranchLoading = false;
       state.error = action.payload;
     })
      .addCase(fetchBusinessUnits.fulfilled, (state, action) => {
        state.businessUnits = action.payload;
      })
      .addCase(fetchUnits.fulfilled, (state, action) => {
        state.units = action.payload;
      });
  },
});

export const { clearOpeningStockError, clearSelectedOpeningStock } = openingStockSlice.actions;
export default openingStockSlice.reducer;