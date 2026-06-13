import { configureStore } from '@reduxjs/toolkit'
import authReducer       from '../features/auth/authSlice'
import courseReducer     from '../features/course/courseSlice'
import progressReducer   from '../features/progress/progressSlice'
import enrollmentReducer from '../features/enrollment/enrollmentSlice'
import quizReducer       from '../features/quiz/quizSlice'

export const store = configureStore({
  reducer: {
    auth:       authReducer,
    course:     courseReducer,
    progress:   progressReducer,
    enrollment: enrollmentReducer,
    quiz:       quizReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }),
})