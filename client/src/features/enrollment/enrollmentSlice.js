import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export const fetchMyEnrollments = createAsyncThunk(
  'enrollment/fetchMy',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/enrollment/my')
      return data.enrollments
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const enrollInCourse = createAsyncThunk(
  'enrollment/enroll',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/enrollment/enroll', payload)
      toast.success('Enrolled successfully!')
      return data.enrollment
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const checkEnrollment = createAsyncThunk(
  'enrollment/check',
  async (courseId, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/enrollment/course/${courseId}`)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const unenrollFromCourse = createAsyncThunk(
  'enrollment/unenroll',
  async (courseId, { rejectWithValue }) => {
    try {
      await api.delete(`/enrollment/unenroll/${courseId}`)
      toast.success('Unenrolled successfully')
      return courseId
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const createPaymentOrder = createAsyncThunk(
  'enrollment/createOrder',
  async (courseId, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/enrollment/create-order', { courseId })
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

const enrollmentSlice = createSlice({
  name: 'enrollment',
  initialState: {
    enrollments:  [],
    isEnrolled:   false,
    enrollment:   null,
    order:        null,
    loading:      false,
    error:        null,
  },
  reducers: {
    clearEnrollmentError: (state) => { state.error = null },
  },
  extraReducers: (builder) => {
    const pending  = (state) => { state.loading = true;  state.error = null }
    const rejected = (state, action) => { state.loading = false; state.error = action.payload }

    builder
      .addCase(fetchMyEnrollments.pending,   pending)
      .addCase(fetchMyEnrollments.fulfilled, (state, action) => {
        state.loading     = false
        state.enrollments = action.payload
      })
      .addCase(fetchMyEnrollments.rejected,  rejected)

      .addCase(enrollInCourse.pending,   pending)
      .addCase(enrollInCourse.fulfilled, (state, action) => {
        state.loading     = false
        state.isEnrolled  = true
        state.enrollment  = action.payload
        state.enrollments.unshift(action.payload)
      })
      .addCase(enrollInCourse.rejected, rejected)

      .addCase(checkEnrollment.fulfilled, (state, action) => {
        state.isEnrolled = action.payload.isEnrolled
        state.enrollment = action.payload.enrollment
      })

      .addCase(unenrollFromCourse.fulfilled, (state, action) => {
        state.enrollments = state.enrollments.filter(
          (e) => e.course?._id !== action.payload
        )
        state.isEnrolled = false
        state.enrollment = null
      })

      .addCase(createPaymentOrder.pending,   pending)
      .addCase(createPaymentOrder.fulfilled, (state, action) => {
        state.loading = false
        state.order   = action.payload
      })
      .addCase(createPaymentOrder.rejected, rejected)
  },
})

export const { clearEnrollmentError } = enrollmentSlice.actions
export default enrollmentSlice.reducer