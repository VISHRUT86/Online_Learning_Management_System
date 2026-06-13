import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchCourseById } from '../../features/course/courseSlice'
import api from '../../api/axios'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import Spinner from '../../components/ui/Spinner'
import toast from 'react-hot-toast'
import {
  Star, Users, Clock, BookOpen, Award,
  Play, Lock, CheckCircle, ShoppingCart, Tag,
} from 'lucide-react'

export default function CourseDetail() {
  const { id }     = useParams()
  const dispatch   = useDispatch()
  const navigate   = useNavigate()
  const { user }   = useSelector((s) => s.auth)
  const { currentCourse: course, loading } = useSelector((s) => s.course)

  const [lectures,     setLectures]     = useState([])
  const [isEnrolled,   setIsEnrolled]   = useState(false)
  const [enrolling,    setEnrolling]    = useState(false)
  const [activeTab,    setActiveTab]    = useState('overview')

  useEffect(() => {
    dispatch(fetchCourseById(id))
  }, [id, dispatch])

  useEffect(() => {
    if (course) {
      // Fetch lectures (public — shows preview info)
      api.get(`/lectures/course/${id}`)
        .then(({ data }) => setLectures(data.lectures || []))
        .catch(() => {})

      // Check enrollment if logged in
      if (user) {
        api.get(`/enrollment/course/${id}`)
          .then(({ data }) => setIsEnrolled(data.isEnrolled))
          .catch(() => {})
      }
    }
  }, [course, id, user])

  // ─── FREE ENROLLMENT ──────────────────────────────────────────────────────
  const handleFreeEnroll = async () => {
    if (!user) return navigate('/login')
    if (user.role !== 'student')
      return toast.error('Only students can enroll in courses')

    setEnrolling(true)
    try {
      await api.post('/enrollment/enroll', { courseId: id })
      toast.success('Enrolled successfully! Happy learning 🎉')
      setIsEnrolled(true)
      navigate(`/learn/${id}`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enrollment failed')
    } finally {
      setEnrolling(false)
    }
  }

  // ─── RAZORPAY PAID ENROLLMENT ─────────────────────────────────────────────
  const handlePaidEnroll = async () => {
    if (!user) return navigate('/login')
    if (user.role !== 'student')
      return toast.error('Only students can enroll in courses')

    setEnrolling(true)
    try {
      // Step 1: Create Razorpay order on backend
      const { data: orderData } = await api.post('/enrollment/create-order', {
        courseId: id,
      })

      // Step 2: Check Razorpay SDK loaded
      if (!window.Razorpay) {
        toast.error('Payment gateway not loaded. Please refresh the page.')
        setEnrolling(false)
        return
      }

      // Step 3: Open Razorpay checkout
      const options = {
        key:         orderData.keyId,
        amount:      orderData.amount,
        currency:    orderData.currency || 'INR',
        name:        'LMS Platform',
        description: orderData.courseName,
        order_id:    orderData.orderId,
        prefill: {
          name:  user.name,
          email: user.email,
        },
        theme: { color: '#4f46e5' },
        modal: {
          ondismiss: () => {
            setEnrolling(false)
            toast.error('Payment cancelled')
          },
        },
        handler: async (response) => {
          // Step 4: Verify payment and enroll
          try {
            await api.post('/enrollment/enroll', {
              courseId:          id,
              paymentId:         response.razorpay_payment_id,
              razorpayOrderId:   response.razorpay_order_id,
              razorpaySignature: response.razorpay_signature,
            })
            toast.success('Payment successful! You are now enrolled 🎉')
            setIsEnrolled(true)
            navigate(`/learn/${id}`)
          } catch (err) {
            toast.error('Payment verification failed. Contact support.')
          } finally {
            setEnrolling(false)
          }
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (response) => {
        toast.error(`Payment failed: ${response.error.description}`)
        setEnrolling(false)
      })
      rzp.open()

    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to initiate payment')
      setEnrolling(false)
    }
  }

  const handleEnroll = () => {
    if (course?.price === 0) {
      handleFreeEnroll()
    } else {
      handlePaidEnroll()
    }
  }

  const formatDuration = (sec) => {
    if (!sec) return '0:00'
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const formatCourseDuration = (mins) => {
    if (!mins) return '0m'
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  if (loading || !course) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <Spinner center />
      </div>
    )
  }

  const freeLectures = lectures.filter((l) => l.isFreePreview)

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      {/* ── Hero banner ──────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900
                       text-white py-12 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Left: Course info */}
          <div className="lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="bg-primary-600 text-white text-xs font-medium
                               px-3 py-1 rounded-full">
                {course.category}
              </span>
              {course.tags?.slice(0, 3).map((tag) => (
                <span key={tag} className="bg-white/10 text-white/80 text-xs
                                            px-2.5 py-1 rounded-full">
                  {tag}
                </span>
              ))}
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight mb-4">
              {course.title}
            </h1>

            <p className="text-gray-300 text-sm leading-relaxed mb-5 line-clamp-3 max-w-2xl">
              {course.description}
            </p>

            {/* Stats row */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-300">
              {course.rating > 0 && (
                <span className="flex items-center gap-1.5">
                  <Star size={14} className="text-yellow-400 fill-yellow-400" />
                  <span className="font-semibold text-white">{course.rating}</span>
                  <span>({course.ratingCount} ratings)</span>
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Users size={14} />
                {course.enrollmentCount.toLocaleString()} students
              </span>
              <span className="flex items-center gap-1.5">
                <Clock size={14} />
                {formatCourseDuration(course.totalDuration)}
              </span>
              <span className="flex items-center gap-1.5">
                <BookOpen size={14} />
                {lectures.length} lectures
              </span>
              {freeLectures.length > 0 && (
                <span className="flex items-center gap-1.5 text-green-400">
                  <Play size={14} />
                  {freeLectures.length} free preview{freeLectures.length > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <p className="text-sm text-gray-400 mt-4">
              Instructor:{' '}
              <span className="text-primary-400 font-medium">
                {course.instructor?.name}
              </span>
            </p>
          </div>

          {/* Right: Enroll card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden
                             sticky top-20">
              {/* Thumbnail */}
              {course.thumbnail ? (
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  className="w-full aspect-video object-cover"
                />
              ) : (
                <div className="w-full aspect-video bg-gray-100 flex items-center
                                 justify-center">
                  <BookOpen size={40} className="text-gray-300" />
                </div>
              )}

              <div className="p-5">
                {/* Price */}
                <div className="flex items-baseline gap-2 mb-5">
                  <span className="text-3xl font-bold text-gray-900">
                    {course.price === 0 ? (
                      <span className="text-green-600">Free</span>
                    ) : (
                      `₹${course.price.toLocaleString('en-IN')}`
                    )}
                  </span>
                  {course.price > 0 && (
                    <span className="text-xs text-gray-400">one-time payment</span>
                  )}
                </div>

                {/* CTA Button */}
                {isEnrolled ? (
                  <Link
                    to={`/learn/${id}`}
                    className="btn-primary w-full flex items-center justify-center gap-2 mb-4"
                  >
                    <Play size={16} /> Continue Learning
                  </Link>
                ) : (
                  <button
                    onClick={handleEnroll}
                    disabled={enrolling || !course || course.status !== 'published'}
                    className="btn-primary w-full flex items-center justify-center
                               gap-2 mb-4 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {enrolling ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/40
                                         border-t-white rounded-full animate-spin" />
                        Processing...
                      </>
                    ) : course.price === 0 ? (
                      <><Play size={16} /> Enroll for Free</>
                    ) : (
                      <><ShoppingCart size={16} /> Enroll Now — ₹{course.price}</>
                    )}
                  </button>
                )}

                {/* What you get */}
                <div className="space-y-2.5 text-sm text-gray-600 border-t
                                 border-gray-100 pt-4">
                  <p className="font-semibold text-gray-800 text-xs uppercase
                                 tracking-wide mb-3">
                    This course includes:
                  </p>
                  {[
                    { icon: Play,         text: `${lectures.length} video lectures` },
                    { icon: Clock,        text: `${formatCourseDuration(course.totalDuration)} of content` },
                    { icon: BookOpen,     text: 'Quizzes & assessments' },
                    { icon: Award,        text: 'Certificate of completion' },
                    { icon: CheckCircle,  text: 'Lifetime access' },
                  ].map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-2.5">
                      <Icon size={14} className="text-green-500 flex-shrink-0" />
                      <span>{text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-1">
            {['overview', 'curriculum'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-4 text-sm font-medium capitalize
                             border-b-2 transition-all ${
                  activeTab === tab
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab}
                {tab === 'curriculum' && (
                  <span className="ml-1.5 text-xs bg-gray-100 text-gray-500
                                    px-1.5 py-0.5 rounded-full">
                    {lectures.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tab Content ──────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto w-full px-4 py-8 grid grid-cols-1
                        lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <>
              <div className="section-card">
                <h2 className="text-lg font-semibold text-gray-900 mb-3">
                  About this course
                </h2>
                <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">
                  {course.description}
                </p>
              </div>

              {course.tags?.length > 0 && (
                <div className="section-card">
                  <h2 className="text-lg font-semibold text-gray-900 mb-3 flex
                                  items-center gap-2">
                    <Tag size={16} /> Tags
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {course.tags.map((tag) => (
                      <span key={tag}
                        className="bg-primary-50 text-primary-700 text-xs font-medium
                                    px-3 py-1.5 rounded-full border border-primary-100">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Curriculum Tab */}
          {activeTab === 'curriculum' && (
            <div className="section-card">
              <h2 className="text-lg font-semibold text-gray-900 mb-1">
                Course Content
              </h2>
              <p className="text-sm text-gray-500 mb-5">
                {lectures.length} lectures ·{' '}
                {formatCourseDuration(course.totalDuration)} total
              </p>

              <div className="space-y-2">
                {lectures.map((lecture, idx) => (
                  <div
                    key={lecture._id}
                    className="flex items-center gap-3 p-3.5 rounded-xl border
                                border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    {/* Index */}
                    <div className="w-7 h-7 rounded-full bg-primary-50 flex items-center
                                     justify-center text-primary-700 text-xs font-bold
                                     flex-shrink-0">
                      {idx + 1}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {lecture.title}
                      </p>
                      {lecture.duration > 0 && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          {formatDuration(lecture.duration)}
                        </p>
                      )}
                    </div>

                    {/* Status */}
                    {lecture.isFreePreview && !isEnrolled ? (
                      <span className="flex items-center gap-1 text-xs font-medium
                                        text-green-600 bg-green-50 px-2 py-1 rounded-lg
                                        flex-shrink-0">
                        <Play size={10} /> Preview
                      </span>
                    ) : isEnrolled ? (
                      <Play size={14} className="text-primary-500 flex-shrink-0" />
                    ) : (
                      <Lock size={13} className="text-gray-300 flex-shrink-0" />
                    )}
                  </div>
                ))}
              </div>

              {!isEnrolled && (
                <div className="mt-5 p-4 bg-primary-50 rounded-xl text-center
                                  border border-primary-100">
                  <p className="text-sm text-primary-700 mb-3">
                    Enroll to unlock all {lectures.length} lectures
                  </p>
                  <button
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="btn-primary text-sm"
                  >
                    {course.price === 0
                      ? 'Enroll for Free'
                      : `Enroll — ₹${course.price}`}
                  </button>
                </div>
              )}
            </div>
          )}

        </div>

        {/* ── Sidebar ───────────────────────────────────────────── */}
        <div className="lg:col-span-1 space-y-4">
          <div className="section-card">
            <h3 className="font-semibold text-gray-900 mb-4">About the Instructor</h3>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center
                               justify-center text-primary-700 font-bold text-lg
                               flex-shrink-0 overflow-hidden">
                {course.instructor?.avatar ? (
                  <img src={course.instructor.avatar} alt=""
                    className="w-full h-full object-cover" />
                ) : course.instructor?.name?.charAt(0)}
              </div>
              <div>
                <p className="font-semibold text-gray-900">
                  {course.instructor?.name}
                </p>
                <p className="text-xs text-gray-500">Instructor</p>
              </div>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              Expert educator on LMS Platform with a focus on practical,
              real-world skills.
            </p>
          </div>

          {/* Course details card */}
          <div className="section-card">
            <h3 className="font-semibold text-gray-900 mb-4">Course Details</h3>
            <div className="space-y-3 text-sm">
              {[
                { label: 'Category',  value: course.category },
                { label: 'Level',     value: 'All levels' },
                { label: 'Language',  value: 'English' },
                { label: 'Lectures',  value: `${lectures.length} lectures` },
                { label: 'Duration',  value: formatCourseDuration(course.totalDuration) },
                { label: 'Access',    value: 'Lifetime' },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center
                                             border-b border-gray-50 pb-2 last:border-0 last:pb-0">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-medium text-gray-800">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </main>

      <Footer />
    </div>
  )
}