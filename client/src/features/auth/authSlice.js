import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'
import toast from 'react-hot-toast'

// ─── ASYNC THUNKS ─────────────────────────────────────────────────────────────

export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/register', userData)
      toast.success(data.message)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Registration failed')
    }
  }
)

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/login', credentials)
      localStorage.setItem('accessToken', data.accessToken)
      toast.success(`Welcome back, ${data.user.name}!`)
      return data.user
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Login failed')
    }
  }
)

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await api.post('/auth/logout')
      localStorage.removeItem('accessToken')
      toast.success('Logged out successfully')
    } catch (err) {
      localStorage.removeItem('accessToken')
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const getMe = createAsyncThunk(
  'auth/getMe',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/auth/me')
      return data.user
    } catch (err) {
      // Token is invalid or expired — clear it
      localStorage.removeItem('accessToken')
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await api.put('/auth/update-profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      toast.success('Profile updated successfully')
      return data.user
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const changePassword = createAsyncThunk(
  'auth/changePassword',
  async (passwords, { rejectWithValue }) => {
    try {
      const { data } = await api.put('/auth/change-password', passwords)
      toast.success(data.message)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const forgotPassword = createAsyncThunk(
  'auth/forgotPassword',
  async (email, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/forgot-password', { email })
      toast.success(data.message)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const resetPassword = createAsyncThunk(
  'auth/resetPassword',
  async ({ token, password }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password })
      toast.success(data.message)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

// ─── SLICE ────────────────────────────────────────────────────────────────────

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user:    null,
    loading: false,
    // Only show loading spinner on initial app load IF a token exists in localStorage.
    // This prevents the flash of login page when a valid session already exists.
    initialLoading: !!localStorage.getItem('accessToken'),
    error: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    setUser: (state, action) => {
      state.user = action.payload
    },
    clearUser: (state) => {
      state.user           = null
      state.initialLoading = false
    },
    setInitialLoading: (state, action) => {
      state.initialLoading = action.payload
    },
  },
  extraReducers: (builder) => {
    const pending  = (state) => { state.loading = true;  state.error = null }
    const rejected = (state, action) => {
      state.loading = false
      state.error   = action.payload
    }

    builder
      // ── Register ──────────────────────────────────────────────
      .addCase(registerUser.pending,   pending)
      .addCase(registerUser.fulfilled, (state) => { state.loading = false })
      .addCase(registerUser.rejected,  rejected)

      // ── Login ─────────────────────────────────────────────────
      .addCase(loginUser.pending,   pending)
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false
        state.user    = action.payload
        state.error   = null
      })
      .addCase(loginUser.rejected, rejected)

      // ── Logout ────────────────────────────────────────────────
      .addCase(logoutUser.fulfilled, (state) => {
        state.user    = null
        state.loading = false
        state.error   = null
      })

      // ── Get Me (on app load) ───────────────────────────────────
      .addCase(getMe.pending, (state) => {
        // Don't set loading — initialLoading already handles the spinner
        state.error = null
      })
      .addCase(getMe.fulfilled, (state, action) => {
        state.initialLoading = false
        state.user           = action.payload
        state.error          = null
      })
      .addCase(getMe.rejected, (state) => {
        state.initialLoading = false
        state.user           = null
        // Don't set error here — token expiry is expected on page reload
      })

      // ── Update Profile ────────────────────────────────────────
      .addCase(updateProfile.pending,   pending)
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.loading = false
        state.user    = action.payload
      })
      .addCase(updateProfile.rejected, rejected)

      // ── Change Password ───────────────────────────────────────
      .addCase(changePassword.pending,   pending)
      .addCase(changePassword.fulfilled, (state) => { state.loading = false })
      .addCase(changePassword.rejected,  rejected)

      // ── Forgot Password ───────────────────────────────────────
      .addCase(forgotPassword.pending,   pending)
      .addCase(forgotPassword.fulfilled, (state) => { state.loading = false })
      .addCase(forgotPassword.rejected,  rejected)

      // ── Reset Password ────────────────────────────────────────
      .addCase(resetPassword.pending,   pending)
      .addCase(resetPassword.fulfilled, (state) => { state.loading = false })
      .addCase(resetPassword.rejected,  rejected)
  },
})

export const { clearError, setUser, clearUser, setInitialLoading } = authSlice.actions
export default authSlice.reducer
