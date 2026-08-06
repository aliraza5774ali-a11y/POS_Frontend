import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import {
  fetchItemTypesRequest,
  createItemTypeRequest,
  updateItemTypeRequest,
  deleteItemTypeRequest,
} from './itemTypeAPI'

const extractErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.'

export const fetchItemTypes = createAsyncThunk(
  'itemTypes/fetchItemTypes',
  async (params, { rejectWithValue }) => {
    try {
      const response = await fetchItemTypesRequest(params)
      return response.data?.data ?? []
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const createItemType = createAsyncThunk(
  'itemTypes/createItemType',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await createItemTypeRequest(payload)
      return response.data?.data
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const updateItemType = createAsyncThunk(
  'itemTypes/updateItemType',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const response = await updateItemTypeRequest(id, payload)
      return response.data?.data
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const deleteItemType = createAsyncThunk(
  'itemTypes/deleteItemType',
  async (id, { rejectWithValue }) => {
    try {
      await deleteItemTypeRequest(id)
      return id
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

const itemTypeSlice = createSlice({
  name: 'itemTypes',
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearItemTypeError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchItemTypes.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchItemTypes.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchItemTypes.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // create
      .addCase(createItemType.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(createItemType.fulfilled, (state, action) => {
        state.saving = false
        if (action.payload) state.items.unshift(action.payload)
      })
      .addCase(createItemType.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // update
      .addCase(updateItemType.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(updateItemType.fulfilled, (state, action) => {
        state.saving = false
        if (action.payload) {
          const index = state.items.findIndex((t) => t.id === action.payload.id)
          if (index !== -1) state.items[index] = action.payload
        }
      })
      .addCase(updateItemType.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // delete
      .addCase(deleteItemType.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(deleteItemType.fulfilled, (state, action) => {
        state.saving = false
        state.items = state.items.filter((t) => t.id !== action.payload)
      })
      .addCase(deleteItemType.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
  },
})

export const { clearItemTypeError } = itemTypeSlice.actions
export default itemTypeSlice.reducer