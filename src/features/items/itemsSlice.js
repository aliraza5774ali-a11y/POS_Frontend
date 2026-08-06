import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import {
  fetchItemsRequest,
  createItemRequest,
  updateItemRequest,
  deleteItemRequest,
} from './itemsAPI'

const extractErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.'

export const fetchItems = createAsyncThunk(
  'items/fetchItems',
  async (params, { rejectWithValue }) => {
    try {
      const response = await fetchItemsRequest(params)
      return response.data?.data ?? []
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const createItem = createAsyncThunk(
  'items/createItem',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await createItemRequest(payload)
      return response.data?.data
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const updateItem = createAsyncThunk(
  'items/updateItem',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const response = await updateItemRequest(id, payload)
      return response.data?.data
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const deleteItem = createAsyncThunk(
  'items/deleteItem',
  async (id, { rejectWithValue }) => {
    try {
      await deleteItemRequest(id)
      return id
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)


const itemSlice = createSlice({
  name: 'items',
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearItemError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchItems.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchItems.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchItems.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // create
      .addCase(createItem.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(createItem.fulfilled, (state, action) => {
        state.saving = false
        if (action.payload) state.items.unshift(action.payload)
      })
      .addCase(createItem.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // update
      .addCase(updateItem.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(updateItem.fulfilled, (state, action) => {
        state.saving = false
        if (action.payload) {
          const index = state.items.findIndex((i) => i.id === action.payload.id)
          if (index !== -1) state.items[index] = action.payload
        }
      })
      .addCase(updateItem.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // delete
      .addCase(deleteItem.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(deleteItem.fulfilled, (state, action) => {
        state.saving = false
        state.items = state.items.filter((i) => i.id !== action.payload)
      })
      .addCase(deleteItem.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
  },
})

export const { clearItemError } = itemSlice.actions
export default itemSlice.reducer