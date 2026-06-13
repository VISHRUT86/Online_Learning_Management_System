import { useSelector, useDispatch } from 'react-redux'
import {
  fetchCourseProgress,
  markLectureComplete,
  fetchMyProgress,
  clearProgress,
} from '../features/progress/progressSlice'

export const useProgress = () => {
  const dispatch = useDispatch()
  const { currentProgress, allProgress, totalLectures, loading } =
    useSelector((s) => s.progress)

  const completedIds = currentProgress?.completedLectures?.map((id) =>
    id.toString()
  ) || []

  const isLectureCompleted = (lectureId) =>
    completedIds.includes(lectureId?.toString())

  const completionPercentage = currentProgress?.completionPercentage || 0
  const isCompleted          = currentProgress?.isCompleted || false

  return {
    currentProgress,
    allProgress,
    totalLectures,
    loading,
    completedIds,
    completionPercentage,
    isCompleted,
    isLectureCompleted,
    fetchCourseProgress: (courseId) => dispatch(fetchCourseProgress(courseId)),
    markComplete:        (lectureId) => dispatch(markLectureComplete(lectureId)),
    fetchMyProgress:     () => dispatch(fetchMyProgress()),
    clearProgress:       () => dispatch(clearProgress()),
  }
}