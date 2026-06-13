import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { getMe } from './features/auth/authSlice'

// Layouts
import StudentLayout    from './components/layouts/StudentLayout'
import InstructorLayout from './components/layouts/InstructorLayout'
import AdminLayout      from './components/layouts/AdminLayout'

// Guards
import ProtectedRoute from './components/ProtectedRoute'
import RoleRoute      from './components/RoleRoute'

// Loading screen for Suspense
import LoadingScreen from './components/ui/LoadingScreen'

// ─── LAZY LOADED PAGES ────────────────────────────────────────────────────────

// Auth
const Login          = lazy(() => import('./pages/auth/Login'))
const Register       = lazy(() => import('./pages/auth/Register'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const ResetPassword  = lazy(() => import('./pages/auth/ResetPassword'))
const VerifyEmail    = lazy(() => import('./pages/auth/VerifyEmail'))

// Public
const Home          = lazy(() => import('./pages/public/Home'))
const CourseCatalog = lazy(() => import('./pages/public/CourseCatalog'))
const CourseDetail  = lazy(() => import('./pages/public/CourseDetail'))
const VerifyCert    = lazy(() => import('./pages/public/VerifyCertificate'))
const NotFound      = lazy(() => import('./pages/public/NotFound'))
const Unauthorized  = lazy(() => import('./pages/public/Unauthorized'))

// Student
const MyLearning     = lazy(() => import('./pages/student/MyLearning'))
const LearnCourse    = lazy(() => import('./pages/student/LearnCourse'))
const QuizPage       = lazy(() => import('./pages/student/QuizPage'))
const MyCertificates = lazy(() => import('./pages/student/MyCertificates'))
const StudentProfile = lazy(() => import('./pages/student/StudentProfile'))

// Instructor
const InstructorDashboard = lazy(() => import('./pages/instructor/Dashboard'))
const CreateCourse        = lazy(() => import('./pages/instructor/CreateCourse'))
const EditCourse          = lazy(() => import('./pages/instructor/EditCourse'))
const ManageLectures      = lazy(() => import('./pages/instructor/ManageLectures'))
const AddQuiz             = lazy(() => import('./pages/instructor/AddQuiz'))
const StudentReports      = lazy(() => import('./pages/instructor/StudentReports'))

// Admin
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'))
const ManageUsers    = lazy(() => import('./pages/admin/ManageUsers'))
const ManageCourses  = lazy(() => import('./pages/admin/ManageCourses'))
const AdminAnalytics = lazy(() => import('./pages/admin/Analytics'))

// ─────────────────────────────────────────────────────────────────────────────

export default function App() {
  const dispatch        = useDispatch()
  const { initialLoading } = useSelector((s) => s.auth)

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      dispatch(getMe())
    } else {
      dispatch({ type: 'auth/getMe/rejected' })
    }
  }, [dispatch])

  if (initialLoading) {
    return <LoadingScreen message="Learn Your Way.." />
  }

  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>

        {/* ── Public Routes ───────────────────────────────────── */}
        <Route path="/"                          element={<Home />} />
        <Route path="/courses"                   element={<CourseCatalog />} />
        <Route path="/courses/:id"               element={<CourseDetail />} />
        <Route path="/login"                     element={<Login />} />
        <Route path="/register"                  element={<Register />} />
        <Route path="/forgot-password"           element={<ForgotPassword />} />
        <Route path="/reset-password/:token"     element={<ResetPassword />} />
        <Route path="/verify-email/:token"       element={<VerifyEmail />} />
        <Route path="/verify-certificate/:certificateId" element={<VerifyCert />} />
        <Route path="/unauthorized"              element={<Unauthorized />} />

        {/* ── Student Routes ──────────────────────────────────── */}
        <Route element={<ProtectedRoute />}>
          <Route element={<StudentLayout />}>
            <Route
              path="/my-learning"
              element={
                <RoleRoute roles={['student']}>
                  <MyLearning />
                </RoleRoute>
              }
            />
            <Route path="/learn/:courseId" element={<LearnCourse />} />
            <Route
              path="/quiz/:quizId"
              element={
                <RoleRoute roles={['student']}>
                  <QuizPage />
                </RoleRoute>
              }
            />
            <Route
              path="/certificates"
              element={
                <RoleRoute roles={['student']}>
                  <MyCertificates />
                </RoleRoute>
              }
            />
            <Route path="/profile" element={<StudentProfile />} />
          </Route>
        </Route>

        {/* ── Instructor Routes ───────────────────────────────── */}
        <Route element={<ProtectedRoute />}>
          <Route
            element={
              <RoleRoute roles={['instructor']}>
                <InstructorLayout />
              </RoleRoute>
            }
          >
            <Route path="/instructor/dashboard"              element={<InstructorDashboard />} />
            <Route path="/instructor/courses/create"         element={<CreateCourse />} />
            <Route path="/instructor/courses/:id/edit"       element={<EditCourse />} />
            <Route path="/instructor/courses/:id/lectures"   element={<ManageLectures />} />
            <Route path="/instructor/courses/:id/quiz"       element={<AddQuiz />} />
            <Route path="/instructor/courses/:id/students"   element={<StudentReports />} />
          </Route>
        </Route>

        {/* ── Admin Routes ────────────────────────────────────── */}
        <Route element={<ProtectedRoute />}>
          <Route
            element={
              <RoleRoute roles={['admin']}>
                <AdminLayout />
              </RoleRoute>
            }
          >
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users"     element={<ManageUsers />} />
            <Route path="/admin/courses"   element={<ManageCourses />} />
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
          </Route>
        </Route>

        {/* ── 404 ─────────────────────────────────────────────── */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </Suspense>
  )
}