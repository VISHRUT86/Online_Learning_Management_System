import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { logoutUser } from '../features/auth/authSlice'

export const useAuth = () => {
  const dispatch  = useDispatch()
  const navigate  = useNavigate()
  const { user, loading, error, initialLoading } = useSelector((s) => s.auth)

  const isAuthenticated = !!user
  const isStudent       = user?.role === 'student'
  const isInstructor    = user?.role === 'instructor'
  const isAdmin         = user?.role === 'admin'

  const logout = async () => {
    await dispatch(logoutUser())
    navigate('/login')
  }

  const getDashboardPath = () => {
    if (isAdmin)      return '/admin/dashboard'
    if (isInstructor) return '/instructor/dashboard'
    return '/my-learning'
  }

  const hasRole = (...roles) => roles.includes(user?.role)

  return {
    user,
    loading,
    error,
    initialLoading,
    isAuthenticated,
    isStudent,
    isInstructor,
    isAdmin,
    logout,
    getDashboardPath,
    hasRole,
  }
}