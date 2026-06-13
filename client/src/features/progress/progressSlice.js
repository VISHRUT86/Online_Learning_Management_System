import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'

export const fetchCourseProgress = createAsyncThunk(
  'progress/fetchCourse',
  async (courseId, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/progress/course/${courseId}`)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const markLectureComplete = createAsyncThunk(
  'progress/markComplete',
  async (lectureId, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/progress/lecture/${lectureId}/complete`)
      return data.progress
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const fetchMyProgress = createAsyncThunk(
  'progress/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/progress/my')
      return data.progress
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

const progressSlice = createSlice({
  name: 'progress',
  initialState: {
    currentProgress: null,
    allProgress:     [],
    totalLectures:   0,
    loading:         false,
    error:           null,
  },
  reducers: {
    clearProgress: (state) => { state.currentProgress = null },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourseProgress.pending,   (state) => { state.loading = true })
      .addCase(fetchCourseProgress.fulfilled, (state, action) => {
        state.loading         = false
        state.currentProgress = action.payload.progress
        state.totalLectures   = action.payload.totalLectures
      })
      .addCase(fetchCourseProgress.rejected, (state, action) => {
        state.loading = false
        state.error   = action.payload
      })

      .addCase(markLectureComplete.fulfilled, (state, action) => {
        state.currentProgress = action.payload
      })

      .addCase(fetchMyProgress.pending,   (state) => { state.loading = true })
      .addCase(fetchMyProgress.fulfilled, (state, action) => {
        state.loading     = false
        state.allProgress = action.payload
      })
      .addCase(fetchMyProgress.rejected, (state) => { state.loading = false })
  },
})

export const { clearProgress } = progressSlice.actions
export default progressSlice.reducer