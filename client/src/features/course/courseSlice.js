import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'
import toast from 'react-hot-toast'

// ─── ASYNC THUNKS ─────────────────────────────────────────────────────────────

export const fetchCourses = createAsyncThunk(
  'course/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const query = new URLSearchParams(params).toString()
      const { data } = await api.get(`/courses?${query}`)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const fetchCourseById = createAsyncThunk(
  'course/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/courses/${id}`)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const fetchMyCourses = createAsyncThunk(
  'course/fetchMy',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/courses/instructor/my')
      return data.courses
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const createCourse = createAsyncThunk(
  'course/create',
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/courses', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      toast.success('Course created successfully! Awaiting admin approval.')
      return data.course
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const updateCourse = createAsyncThunk(
  'course/update',
  async ({ id, formData }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/courses/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      toast.success('Course updated successfully')
      return data.course
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const deleteCourse = createAsyncThunk(
  'course/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/courses/${id}`)
      toast.success('Course deleted successfully')
      return id
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const fetchCategories = createAsyncThunk(
  'course/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/courses/categories')
      return data.categories
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

// ─── SLICE ────────────────────────────────────────────────────────────────────

const courseSlice = createSlice({
  name: 'course',
  initialState: {
    courses:        [],
    currentCourse:  null,
    myCourses:      [],
    categories:     [],
    total:          0,
    page:           1,
    pages:          1,
    loading:        false,
    error:          null,
    isEnrolled:     false,
  },
  reducers: {
    clearCurrentCourse: (state) => { state.currentCourse = null },
    clearError:         (state) => { state.error = null },
    setPage:            (state, action) => { state.page = action.payload },
  },
  extraReducers: (builder) => {
    const pending  = (state) => { state.loading = true;  state.error = null }
    const rejected = (state, action) => { state.loading = false; state.error = action.payload }

    builder
      .addCase(fetchCourses.pending,   pending)
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.loading = false
        state.courses = action.payload.courses
        state.total   = action.payload.total
        state.page    = action.payload.page
        state.pages   = action.payload.pages
      })
      .addCase(fetchCourses.rejected,  rejected)

      .addCase(fetchCourseById.pending,   pending)
      .addCase(fetchCourseById.fulfilled, (state, action) => {
        state.loading       = false
        state.currentCourse = action.payload.course
        state.isEnrolled    = action.payload.isEnrolled
      })
      .addCase(fetchCourseById.rejected, rejected)

      .addCase(fetchMyCourses.pending,   pending)
      .addCase(fetchMyCourses.fulfilled, (state, action) => {
        state.loading   = false
        state.myCourses = action.payload
      })
      .addCase(fetchMyCourses.rejected, rejected)

      .addCase(createCourse.pending,   pending)
      .addCase(createCourse.fulfilled, (state, action) => {
        state.loading = false
        state.myCourses.unshift(action.payload)
      })
      .addCase(createCourse.rejected,  rejected)

      .addCase(updateCourse.pending,   pending)
      .addCase(updateCourse.fulfilled, (state, action) => {
        state.loading   = false
        state.myCourses = state.myCourses.map((c) =>
          c._id === action.payload._id ? action.payload : c
        )
      })
      .addCase(updateCourse.rejected, rejected)

      .addCase(deleteCourse.pending,   pending)
      .addCase(deleteCourse.fulfilled, (state, action) => {
        state.loading   = false
        state.myCourses = state.myCourses.filter((c) => c._id !== action.payload)
      })
      .addCase(deleteCourse.rejected, rejected)

      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload
      })
  },
})

export const { clearCurrentCourse, clearError, setPage } = courseSlice.actions
export default courseSlice.reducer