import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import {
  fetchShelvesRequest,
  createShelveRequest,
  updateShelveRequest,
  deleteShelveRequest,
} from './itemShelveAPI'

const extractErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.'

export const fetchShelves = createAsyncThunk(
  'shelves/fetchShelves',
  async (params, { rejectWithValue }) => {
    try {
      const response = await fetchShelvesRequest(params)
      return response.data?.data ?? []
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const createShelve = createAsyncThunk(
  'shelves/createShelve',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await createShelveRequest(payload)
      return response.data?.data
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const updateShelve = createAsyncThunk(
  'shelves/updateShelve',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const response = await updateShelveRequest(id, payload)
      return response.data?.data
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

export const deleteShelve = createAsyncThunk(
  'shelves/deleteShelve',
  async (id, { rejectWithValue }) => {
    try {
      await deleteShelveRequest(id)
      return id
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error))
    }
  },
)

const itemShelveSlice = createSlice({
  name: 'shelves',
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearShelveError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchShelves.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchShelves.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchShelves.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // create
      .addCase(createShelve.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(createShelve.fulfilled, (state, action) => {
        state.saving = false
        if (action.payload) state.items.unshift(action.payload)
      })
      .addCase(createShelve.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // update
      .addCase(updateShelve.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(updateShelve.fulfilled, (state, action) => {
        state.saving = false
        if (action.payload) {
          const index = state.items.findIndex((s) => s.id === action.payload.id)
          if (index !== -1) state.items[index] = action.payload
        }
      })
      .addCase(updateShelve.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // delete
      .addCase(deleteShelve.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(deleteShelve.fulfilled, (state, action) => {
        state.saving = false
        state.items = state.items.filter((s) => s.id !== action.payload)
      })
      .addCase(deleteShelve.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
  },
})

export const { clearShelveError } = itemShelveSlice.actions
export default itemShelveSlice.reducer