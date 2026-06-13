import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchCourses } from '../../features/course/courseSlice'
import CourseCard from '../../components/CourseCard'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import {
  GraduationCap, BookOpen, Award, Users,
  ArrowRight, Star, CheckCircle, Play
} from 'lucide-react'

const stats = [
  { label: 'Students',    value: '10,000+', icon: Users },
  { label: 'Courses',     value: '500+',    icon: BookOpen },
  { label: 'Instructors', value: '100+',    icon: GraduationCap },
  { label: 'Certificates', value: '5,000+', icon: Award },
]

const features = [
  {
    icon: Play,
    title: 'HD Video Lectures',
    desc: 'Watch high-quality video content anytime, anywhere on any device.',
  },
  {
    icon: CheckCircle,
    title: 'Quizzes & Assessments',
    desc: 'Test your knowledge with auto-graded quizzes after every module.',
  },
  {
    icon: Award,
    title: 'Certificates',
    desc: 'Earn verifiable certificates upon completing any course.',
  },
  {
    icon: Users,
    title: 'Expert Instructors',
    desc: 'Learn from industry professionals with real-world experience.',
  },
]

export default function Home() {
  const dispatch         = useDispatch()
  const { courses, loading } = useSelector((s) => s.course)

  useEffect(() => {
    dispatch(fetchCourses({ limit: 6, sort: '-enrollmentCount' }))
  }, [dispatch])

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* ── Hero ──────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-800
                           text-white py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <span className="inline-block bg-white/20 text-white text-sm font-medium
                           px-4 py-1.5 rounded-full mb-6">
            🎓 Learn. Build. Grow.
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
            Unlock Your Potential<br />
            <span className="text-yellow-300">Learn Without Limits</span>
          </h1>
          <p className="text-primary-100 text-lg max-w-2xl mx-auto mb-10">
            Access hundreds of courses taught by expert instructors.
            Learn at your own pace, earn certificates, and advance your career.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/courses"
              className="bg-white text-primary-700 font-semibold px-8 py-3.5
                         rounded-xl hover:bg-primary-50 transition-all duration-200
                         flex items-center justify-center gap-2"
            >
              Browse Courses <ArrowRight size={18} />
            </Link>
            <Link
              to="/register"
              className="bg-white/10 border border-white/30 text-white font-semibold
                         px-8 py-3.5 rounded-xl hover:bg-white/20 transition-all duration-200"
            >
              Start for Free
            </Link>
          </div>
        </div>
      </section>

      {/* ── Stats ─────────────────────────────────────────── */}
      <section className="bg-white py-12 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map(({ label, value, icon: Icon }) => (
              <div key={label} className="text-center">
                <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center
                                justify-center mx-auto mb-3">
                  <Icon size={22} className="text-primary-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
                <p className="text-sm text-gray-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured Courses ──────────────────────────────── */}
      <section className="py-16 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Popular Courses</h2>
              <p className="text-gray-500 text-sm mt-1">
                Join thousands of students learning these top courses
              </p>
            </div>
            <Link
              to="/courses"
              className="text-sm text-primary-600 font-medium hover:text-primary-700
                         flex items-center gap-1"
            >
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="card overflow-hidden animate-pulse">
                  <div className="aspect-video bg-gray-200" />
                  <div className="p-4 space-y-3">
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                    <div className="h-4 bg-gray-200 rounded w-full" />
                    <div className="h-3 bg-gray-200 rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.slice(0, 6).map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────── */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Everything you need to learn
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto text-sm">
              Our platform provides all the tools and resources for an
              exceptional learning experience.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center p-6 rounded-2xl
                                          bg-gray-50 hover:bg-primary-50
                                          transition-colors duration-200">
                <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center
                                justify-center mx-auto mb-4">
                  <Icon size={22} className="text-primary-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────── */}
      <section className="bg-primary-600 py-16 px-4 text-white text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Ready to start learning?</h2>
          <p className="text-primary-100 mb-8">
            Join over 10,000 students already learning on our platform.
          </p>
          <Link
            to="/register"
            className="bg-white text-primary-700 font-semibold px-10 py-3.5
                       rounded-xl hover:bg-primary-50 transition-all duration-200
                       inline-flex items-center gap-2"
          >
            Get Started Free <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  )
}