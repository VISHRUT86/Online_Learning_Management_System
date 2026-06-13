import { useSelector, useDispatch } from 'react-redux'
import {
  fetchCourses,
  fetchCourseById,
  fetchMyCourses,
  fetchCategories,
  createCourse,
  updateCourse,
  deleteCourse,
  clearCurrentCourse,
} from '../features/course/courseSlice'

export const useCourse = () => {
  const dispatch = useDispatch()
  const {
    courses, currentCourse, myCourses, categories,
    total, page, pages, loading, error, isEnrolled,
  } = useSelector((s) => s.course)

  return {
    // State
    courses,
    currentCourse,
    myCourses,
    categories,
    total,
    page,
    pages,
    loading,
    error,
    isEnrolled,

    // Actions
    fetchCourses:       (params) => dispatch(fetchCourses(params)),
    fetchCourseById:    (id)     => dispatch(fetchCourseById(id)),
    fetchMyCourses:     ()       => dispatch(fetchMyCourses()),
    fetchCategories:    ()       => dispatch(fetchCategories()),
    createCourse:       (data)   => dispatch(createCourse(data)),
    updateCourse:       (id, data) => dispatch(updateCourse({ id, formData: data })),
    deleteCourse:       (id)     => dispatch(deleteCourse(id)),
    clearCurrentCourse: ()       => dispatch(clearCurrentCourse()),
  }
}