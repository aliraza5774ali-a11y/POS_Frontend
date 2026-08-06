import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchCategoriesRequest,
  createCategoryRequest,
  updateCategoryRequest,
  deleteCategoryRequest,
} from "./categoryAPI";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

export const fetchCategories = createAsyncThunk(
  "categories/fetchCategories",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchCategoriesRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load categories."));
    }
  }
);

export const createCategory = createAsyncThunk(
  "categories/createCategory",
  async (payload, { rejectWithValue }) => {
    try {
      return await createCategoryRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not create category."));
    }
  }
);

export const updateCategory = createAsyncThunk(
  "categories/updateCategory",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateCategoryRequest(payload);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update category."));
    }
  }
);

export const deleteCategory = createAsyncThunk(
  "categories/deleteCategory",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteCategoryRequest(id);
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not delete category."));
    }
  }
);

const categorySlice = createSlice({
  name: "categories",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearCategoriesError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createCategory.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createCategory.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createCategory.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateCategory.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateCategory.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex((c) => c.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateCategory.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteCategory.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c.id !== action.payload);
      })
      .addCase(deleteCategory.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearCategoriesError } = categorySlice.actions;
export default categorySlice.reducer;