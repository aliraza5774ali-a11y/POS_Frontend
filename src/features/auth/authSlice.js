import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  loginRequest,
  fetchCurrentUserRequest,
  changePasswordRequest,
  updateProfileRequest,
  fetchPermissionsRequest,
} from "./authAPI";
import { setOnUnauthorized } from "../../api/axiosClient";

function extractErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

const storedToken = localStorage.getItem("pos_token");
const storedUser = localStorage.getItem("pos_user");

const initialState = {
  token: storedToken || null,
  user: storedUser ? JSON.parse(storedUser) : null,
  role: storedUser ? JSON.parse(storedUser).role : null,
  // Flat array of permission_key strings (e.g. "ACCESS.GROUPS.READ"). No
  // role === 'admin' bypass anywhere — an admin account only has access
  // because seed:admin puts it in a group with everything ALLOWed.
  permissions: storedUser ? JSON.parse(storedUser).permissions || [] : [],
  isAuthenticated: Boolean(storedToken),
  loading: false,
  error: null,
  changePasswordStatus: "idle", // idle | loading | succeeded | failed
  updateProfileStatus: "idle", // idle | loading | succeeded | failed
};

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async ({ identifier, password }, { rejectWithValue }) => {
    try {
      return await loginRequest({ identifier, password });
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Login failed. Please try again."));
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchCurrentUserRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load your session."));
    }
  }
);

export const fetchPermissions = createAsyncThunk(
  "auth/fetchPermissions",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchPermissionsRequest();
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not load permissions."));
    }
  }
);

export const changePassword = createAsyncThunk(
  "auth/changePassword",
  async ({ currentPassword, newPassword }, { rejectWithValue }) => {
    try {
      return await changePasswordRequest({ currentPassword, newPassword });
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not change password."));
    }
  }
);

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async ({ name, email }, { rejectWithValue }) => {
    try {
      return await updateProfileRequest({ name, email });
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error, "Could not update profile."));
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError(state) {
      state.error = null;
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.role = null;
      state.permissions = [];
      state.isAuthenticated = false;
      localStorage.removeItem("pos_token");
      localStorage.removeItem("pos_user");
    },
    // Lets the accessControl slice push a fresh permissions array in after
    // GET /access-control/me/permissions, without a full re-login — e.g.
    // right after an admin changes this user's group elsewhere.
    setPermissions(state, action) {
      state.permissions = action.payload;
      if (state.user) {
        state.user = { ...state.user, permissions: action.payload };
        localStorage.setItem("pos_user", JSON.stringify(state.user));
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        const { token, user } = action.payload;
        state.loading = false;
        state.token = token;
        state.user = user;
        state.role = user.role;
        state.permissions = user.permissions || [];
        state.isAuthenticated = true;
        localStorage.setItem("pos_token", token);
        localStorage.setItem("pos_user", JSON.stringify(user));
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
      })
      // Fetch current user (session restore / refresh)
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.role = action.payload.role;
        state.permissions = action.payload.permissions || [];
        state.isAuthenticated = true;
        localStorage.setItem("pos_user", JSON.stringify(action.payload));
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        // Token invalid/expired — fall back to logged-out state.
        state.token = null;
        state.user = null;
        state.role = null;
        state.permissions = [];
        state.isAuthenticated = false;
        localStorage.removeItem("pos_token");
        localStorage.removeItem("pos_user");
      })
      // Fetch permissions (standalone refresh, e.g. after a group change)
      .addCase(fetchPermissions.fulfilled, (state, action) => {
        state.permissions = action.payload || [];
        if (state.user) {
          state.user = { ...state.user, permissions: action.payload || [] };
          localStorage.setItem("pos_user", JSON.stringify(state.user));
        }
      })
      // Change password
      .addCase(changePassword.pending, (state) => {
        state.changePasswordStatus = "loading";
        state.error = null;
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.changePasswordStatus = "succeeded";
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.changePasswordStatus = "failed";
        state.error = action.payload;
      })
      // Update profile (name/email)
      .addCase(updateProfile.pending, (state) => {
        state.updateProfileStatus = "loading";
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.updateProfileStatus = "succeeded";
        state.user = action.payload;
        state.permissions = action.payload.permissions || [];
        localStorage.setItem("pos_user", JSON.stringify(action.payload));
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.updateProfileStatus = "failed";
        state.error = action.payload;
      });
  },
});

export const { clearError, logout, setPermissions } = authSlice.actions;

// Wire the axios 401 interceptor to Redux logout without a circular import:
// the store calls this once at startup (see app/store.js).
export function bindAuthInterceptor(dispatch) {
  setOnUnauthorized(() => dispatch(logout()));
}

export default authSlice.reducer;