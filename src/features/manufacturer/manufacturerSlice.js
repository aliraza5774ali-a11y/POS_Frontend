import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchManufacturersRequest,
  createManufacturerRequest,
  updateManufacturerRequest,
  deleteManufacturerRequest,
} from "./manufacturerAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchManufacturers = createAsyncThunk(
  "manufacturers/fetchManufacturers",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchManufacturersRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load manufacturers."));
    }
  }
);

export const createManufacturer = createAsyncThunk(
  "manufacturers/createManufacturer",
  async (payload, { getState, rejectWithValue }) => {
    try {
      // Frontend generates the next MFR000X code from whatever's currently
      // loaded in state, rather than relying on the backend to assign it.
      const existingIds = getState().manufacturers.items.map((m) => m.manufacturer_id);
      const manufacturer_id = getNextManufacturerId(existingIds);
      return await createManufacturerRequest({ ...payload, manufacturer_id });
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not create manufacturer."));
    }
  }
);

// Looks at ids like "MFR005" and returns the next one, e.g. "MFR006".
// Falls back to "MFR001" if there are none yet.
function getNextManufacturerId(existingIds) {
  const numbers = existingIds
    .map((id) => {
      const match = /^MFR(\d+)$/.exec(id || "");
      return match ? parseInt(match[1], 10) : null;
    })
    .filter((n) => n !== null);

  const nextNumber = numbers.length ? Math.max(...numbers) + 1 : 1;
  return `MFR${String(nextNumber).padStart(3, "0")}`;
}

export const updateManufacturer = createAsyncThunk(
  "manufacturers/updateManufacturer",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateManufacturerRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update manufacturer."));
    }
  }
);

export const deleteManufacturer = createAsyncThunk(
  "manufacturers/deleteManufacturer",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteManufacturerRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete manufacturer."));
    }
  }
);

const manufacturerSlice = createSlice({
  name: "manufacturers",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearManufacturersError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchManufacturers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchManufacturers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchManufacturers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createManufacturer.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createManufacturer.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createManufacturer.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateManufacturer.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateManufacturer.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex((m) => m.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateManufacturer.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteManufacturer.fulfilled, (state, action) => {
        state.items = state.items.filter((m) => m.id !== action.payload);
      })
      .addCase(deleteManufacturer.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearManufacturersError } = manufacturerSlice.actions;
export default manufacturerSlice.reducer;