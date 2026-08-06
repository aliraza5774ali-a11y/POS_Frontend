import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getBusinessUnits,
  getBusinessUnitById,
  createBusinessUnit as createBusinessUnitAPI,
  updateBusinessUnit as updateBusinessUnitAPI,
  deleteBusinessUnit as deleteBusinessUnitAPI,
} from "./businessUnitAPI";

// ── Thunks ──────────────────────────────────────────────────────────────

export const fetchBusinessUnits = createAsyncThunk(
  "businessUnit/fetchBusinessUnits",
  async (params, { rejectWithValue }) => {
    try {
      const res = await getBusinessUnits(params);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to fetch business units");
    }
  }
);

export const fetchBusinessUnitById = createAsyncThunk(
  "businessUnit/fetchBusinessUnitById",
  async (id, { rejectWithValue }) => {
    try {
      const res = await getBusinessUnitById(id);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to fetch business unit");
    }
  }
);

export const createBusinessUnit = createAsyncThunk(
  "businessUnit/createBusinessUnit",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await createBusinessUnitAPI(payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to create business unit");
    }
  }
);

export const updateBusinessUnit = createAsyncThunk(
  "businessUnit/updateBusinessUnit",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const res = await updateBusinessUnitAPI(id, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to update business unit");
    }
  }
);

export const deleteBusinessUnit = createAsyncThunk(
  "businessUnit/deleteBusinessUnit",
  async (id, { rejectWithValue }) => {
    try {
      await deleteBusinessUnitAPI(id);
      return id;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || "Failed to delete business unit");
    }
  }
);

// ── Slice ───────────────────────────────────────────────────────────────

const businessUnitSlice = createSlice({
  name: "businessUnit",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetch all
      .addCase(fetchBusinessUnits.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBusinessUnits.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchBusinessUnits.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // fetch one
      .addCase(fetchBusinessUnitById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBusinessUnitById.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(fetchBusinessUnitById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // create
      .addCase(createBusinessUnit.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createBusinessUnit.fulfilled, (state, action) => {
        state.saving = false;
        state.items = [action.payload, ...state.items];
      })
      .addCase(createBusinessUnit.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      // update
      .addCase(updateBusinessUnit.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateBusinessUnit.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((b) => (b.id === action.payload.id ? action.payload : b));
      })
      .addCase(updateBusinessUnit.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      // delete
      .addCase(deleteBusinessUnit.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteBusinessUnit.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((b) => b.id !== action.payload);
      })
      .addCase(deleteBusinessUnit.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });
  },
});

// ── Selectors ───────────────────────────────────────────────────────────

export const selectBusinessUnits = (state) => state.businessUnits.items;
export const selectBusinessUnitLoading = (state) => state.businessUnits.loading;
export const selectBusinessUnitSaving = (state) => state.businessUnits.saving;
export const selectBusinessUnitError = (state) => state.businessUnits.error;

export const { clearError } = businessUnitSlice.actions;
export default businessUnitSlice.reducer;