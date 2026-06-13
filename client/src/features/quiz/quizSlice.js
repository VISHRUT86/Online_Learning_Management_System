import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export const fetchCourseQuizzes = createAsyncThunk(
  'quiz/fetchCourse',
  async (courseId, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/quiz/course/${courseId}`)
      return data.quizzes
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const fetchQuizById = createAsyncThunk(
  'quiz/fetchById',
  async (quizId, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/quiz/${quizId}`)
      return data.quiz
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const submitQuizAttempt = createAsyncThunk(
  'quiz/submit',
  async ({ quizId, answers }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/quiz/${quizId}/attempt`, { answers })
      return data.result
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const fetchMyAttempts = createAsyncThunk(
  'quiz/myAttempts',
  async (quizId, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/quiz/${quizId}/attempts/me`)
      return data.attempts
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const createQuiz = createAsyncThunk(
  'quiz/create',
  async ({ courseId, quizData }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/quiz/course/${courseId}`, quizData)
      toast.success('Quiz created!')
      return data.quiz
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

export const deleteQuiz = createAsyncThunk(
  'quiz/delete',
  async (quizId, { rejectWithValue }) => {
    try {
      await api.delete(`/quiz/${quizId}`)
      toast.success('Quiz deleted')
      return quizId
    } catch (err) {
      return rejectWithValue(err.response?.data?.message)
    }
  }
)

const quizSlice = createSlice({
  name: 'quiz',
  initialState: {
    quizzes:     [],
    currentQuiz: null,
    result:      null,
    attempts:    [],
    loading:     false,
    error:       null,
  },
  reducers: {
    clearResult:     (state) => { state.result      = null },
    clearCurrentQuiz:(state) => { state.currentQuiz = null },
  },
  extraReducers: (builder) => {
    const pending  = (state) => { state.loading = true;  state.error = null }
    const rejected = (state, action) => { state.loading = false; state.error = action.payload }

    builder
      .addCase(fetchCourseQuizzes.pending,   pending)
      .addCase(fetchCourseQuizzes.fulfilled, (state, action) => {
        state.loading = false
        state.quizzes = action.payload
      })
      .addCase(fetchCourseQuizzes.rejected, rejected)

      .addCase(fetchQuizById.pending,   pending)
      .addCase(fetchQuizById.fulfilled, (state, action) => {
        state.loading     = false
        state.currentQuiz = action.payload
      })
      .addCase(fetchQuizById.rejected, rejected)

      .addCase(submitQuizAttempt.pending,   pending)
      .addCase(submitQuizAttempt.fulfilled, (state, action) => {
        state.loading = false
        state.result  = action.payload
      })
      .addCase(submitQuizAttempt.rejected, rejected)

      .addCase(fetchMyAttempts.fulfilled, (state, action) => {
        state.attempts = action.payload
      })

      .addCase(createQuiz.fulfilled, (state, action) => {
        state.loading = false
        state.quizzes.push(action.payload)
      })

      .addCase(deleteQuiz.fulfilled, (state, action) => {
        state.quizzes = state.quizzes.filter((q) => q._id !== action.payload)
      })
  },
})

export const { clearResult, clearCurrentQuiz } = quizSlice.actions
export default quizSlice.reducer