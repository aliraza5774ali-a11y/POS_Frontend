import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchSubcategoriesRequest,
  createSubcategoryRequest,
  updateSubcategoryRequest,
  deleteSubcategoryRequest,
} from "./subcategoryAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchSubcategories = createAsyncThunk(
  "subcategories/fetchSubcategories",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchSubcategoriesRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load subcategories."));
    }
  }
);

export const createSubcategory = createAsyncThunk(
  "subcategories/createSubcategory",
  async (payload, { rejectWithValue }) => {
    try {
      return await createSubcategoryRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not create subcategory."));
    }
  }
);

export const updateSubcategory = createAsyncThunk(
  "subcategories/updateSubcategory",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateSubcategoryRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update subcategory."));
    }
  }
);

export const deleteSubcategory = createAsyncThunk(
  "subcategories/deleteSubcategory",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteSubcategoryRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete subcategory."));
    }
  }
);

const subcategorySlice = createSlice({
  name: "subcategories",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearSubcategoriesError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSubcategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSubcategories.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchSubcategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createSubcategory.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createSubcategory.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createSubcategory.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateSubcategory.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateSubcategory.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex((s) => s.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateSubcategory.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteSubcategory.fulfilled, (state, action) => {
        state.items = state.items.filter((s) => s.id !== action.payload);
      })
      .addCase(deleteSubcategory.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearSubcategoriesError } = subcategorySlice.actions;
export default subcategorySlice.reducer;