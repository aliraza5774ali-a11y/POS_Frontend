import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import {
  fetchItemUnitsRequest,
  createItemUnitRequest,
  updateItemUnitRequest,
  deleteItemUnitRequest,
} from './itemUnitAPI'

const extractErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.'

export const fetchItemUnits = createAsyncThunk(
  'itemUnits/fetchItemUnits',
  async (params, { rejectWithValue }) => {
    try {
      const response = await fetchItemUnitsRequest(params)
      return response.data?.data ?? []
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const createItemUnit = createAsyncThunk(
  'itemUnits/createItemUnit',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await createItemUnitRequest(payload)
      return response.data?.data
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const updateItemUnit = createAsyncThunk(
  'itemUnits/updateItemUnit',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const response = await updateItemUnitRequest(id, payload)
      return response.data?.data
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const deleteItemUnit = createAsyncThunk(
  'itemUnits/deleteItemUnit',
  async (id, { rejectWithValue }) => {
    try {
      await deleteItemUnitRequest(id)
      return id
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

const itemUnitSlice = createSlice({
  name: 'itemUnits',
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearItemUnitError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchItemUnits.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchItemUnits.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchItemUnits.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // create
      .addCase(createItemUnit.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(createItemUnit.fulfilled, (state, action) => {
        state.saving = false
        if (action.payload) state.items.unshift(action.payload)
      })
      .addCase(createItemUnit.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // update
      .addCase(updateItemUnit.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(updateItemUnit.fulfilled, (state, action) => {
        state.saving = false
        if (action.payload) {
          const index = state.items.findIndex((u) => u.id === action.payload.id)
          if (index !== -1) state.items[index] = action.payload
        }
      })
      .addCase(updateItemUnit.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // delete
      .addCase(deleteItemUnit.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(deleteItemUnit.fulfilled, (state, action) => {
        state.saving = false
        state.items = state.items.filter((u) => u.id !== action.payload)
      })
      .addCase(deleteItemUnit.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
  },
})

export const { clearItemUnitError } = itemUnitSlice.actions
export default itemUnitSlice.reducer