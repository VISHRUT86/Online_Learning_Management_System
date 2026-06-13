import { useEffect, useState, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import api from '../../api/axios'
import { markLectureComplete } from '../../features/progress/progressSlice'
import ProgressBar from '../../components/ui/ProgressBar'
import Spinner from '../../components/ui/Spinner'
import {
  CheckCircle, Circle, ChevronLeft, ChevronRight,
  List, BookOpen, Award, FileQuestion, Download,
  Play, ArrowLeft,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function LearnCourse() {
  const { courseId } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const [course, setCourse] = useState(null)
  const [lectures, setLectures] = useState([])
  const [activeLecture, setActiveLecture] = useState(null)
  const [progress, setProgress] = useState(null)
  const [completedIds, setCompletedIds] = useState([])
  const [totalLectures, setTotalLectures] = useState(0)
  const [quizzes, setQuizzes] = useState([])
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [markedCurrent, setMarkedCurrent] = useState(false)
  const [activeTab, setActiveTab] = useState('lectures')
  const videoRef = useRef(null)

  useEffect(() => {
    Promise.all([
      api.get(`/courses/${courseId}`),
      api.get(`/lectures/course/${courseId}`),
      api.get(`/progress/course/${courseId}`),
      api.get(`/quiz/course/${courseId}`),
    ])
      .then(([courseRes, lectureRes, progressRes, quizRes]) => {
        setCourse(courseRes.data.course)

        const lecs = lectureRes.data.lectures || []
        setLectures(lecs)

        const prog = progressRes.data.progress
        setProgress(prog)
        setTotalLectures(progressRes.data.totalLectures || lecs.length)
        setCompletedIds(
          prog?.completedLectures?.map((id) => id.toString()) || []
        )

        setQuizzes(quizRes.data.quizzes || [])

        const lastId = prog?.lastWatchedLecture?._id || prog?.lastWatchedLecture
        const resumeLecture = lastId
          ? lecs.find((l) => l._id.toString() === lastId.toString())
          : null

        setActiveLecture(resumeLecture || lecs[0] || null)
      })
      .catch(() => toast.error('Failed to load course content'))
      .finally(() => setLoading(false))
  }, [courseId])

  useEffect(() => {
    setMarkedCurrent(false)
  }, [activeLecture?._id])

  const handleTimeUpdate = async () => {
    const video = videoRef.current
    if (!video || markedCurrent || !activeLecture) return

    if (video.duration > 0 && video.currentTime / video.duration > 0.9) {
      setMarkedCurrent(true)
      try {
        const result = await dispatch(markLectureComplete(activeLecture._id))
        if (markLectureComplete.fulfilled.match(result)) {
          const updated = result.payload
          setProgress(updated)

          const ids = updated.completedLectures?.map((id) => id.toString()) || []
          setCompletedIds(ids)

          if (updated.isCompleted) {
            toast.success('🎉 Course completed! Generating your certificate...')
            api.get(`/certificates/course/${courseId}/generate`).catch(() => {})
          }
        }
      } catch {}
    }
  }

  const currentIndex = lectures.findIndex((l) => l._id === activeLecture?._id)
  const prevLecture = currentIndex > 0 ? lectures[currentIndex - 1] : null
  const nextLecture =
    currentIndex < lectures.length - 1 ? lectures[currentIndex + 1] : null

  const completionPct =
    totalLectures > 0
      ? Math.round((completedIds.length / totalLectures) * 100)
      : 0

  const isCompleted = (id) => completedIds.includes(id.toString())

  if (loading) return <Spinner center />

  return (
    <div className="h-screen flex flex-col bg-gray-900 overflow-hidden">
      <header className="bg-gray-900 border-b border-gray-700 px-4 py-3 flex items-center gap-3 flex-shrink-0 z-30">
        <button
          onClick={() => navigate('/my-learning')}
          className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm transition-colors"
        >
          <ArrowLeft size={16} /> My Learning
        </button>

        <div className="w-px h-4 bg-gray-700" />

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm transition-colors"
        >
          <List size={16} />
          <span className="hidden sm:inline">Contents</span>
        </button>

        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium truncate">
            {activeLecture?.title}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-gray-400">
          <span>{completionPct}% complete</span>
          <div className="w-20 bg-gray-700 rounded-full h-1.5">
            <div
              className="bg-primary-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside
          className={`
            flex-shrink-0 bg-white border-r border-gray-100 flex flex-col
            transition-all duration-300 overflow-hidden
            ${sidebarOpen ? 'w-72' : 'w-0'}
          `}
        >
          <div className="p-4 border-b border-gray-100 flex-shrink-0">
            <h2 className="font-bold text-gray-900 text-sm line-clamp-2 mb-2">
              {course?.title}
            </h2>
            <ProgressBar percentage={completionPct} size="sm" />
            <p className="text-xs text-gray-400 mt-1">
              {completedIds.length} / {totalLectures} lectures completed
            </p>
          </div>

          <div className="flex border-b border-gray-100 flex-shrink-0">
            {[
              { key: 'lectures', label: `Lectures (${lectures.length})` },
              { key: 'quizzes', label: `Quizzes (${quizzes.length})` },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex-1 py-2.5 text-xs font-medium transition-all ${
                  activeTab === key
                    ? 'text-primary-600 border-b-2 border-primary-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto py-2">
            {activeTab === 'lectures' && (
              <div className="px-2">
                {lectures.map((lecture, idx) => {
                  const done = isCompleted(lecture._id)
                  const active = activeLecture?._id === lecture._id

                  return (
                    <button
                      key={lecture._id}
                      onClick={() => setActiveLecture(lecture)}
                      className={`w-full text-left flex items-start gap-2.5 p-3 rounded-xl mb-1 transition-all ${
                        active
                          ? 'bg-primary-50 text-primary-700'
                          : 'hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        {done ? (
                          <CheckCircle size={15} className="text-green-500" />
                        ) : (
                          <Circle
                            size={15}
                            className={active ? 'text-primary-400' : 'text-gray-300'}
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-medium line-clamp-2 ${
                            active ? 'text-primary-700' : 'text-gray-800'
                          }`}
                        >
                          {idx + 1}. {lecture.title}
                        </p>

                        {lecture.duration > 0 && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            {Math.floor(lecture.duration / 60)}:
                            {String(lecture.duration % 60).padStart(2, '0')}
                          </p>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {activeTab === 'quizzes' && (
              <div className="px-2">
                {quizzes.length === 0 ? (
                  <div className="text-center py-8">
                    <FileQuestion size={28} className="text-gray-200 mx-auto mb-2" />
                    <p className="text-xs text-gray-400">No quizzes yet</p>
                  </div>
                ) : (
                  quizzes.map((quiz) => (
                    <div
                      key={quiz._id}
                      className="p-3 rounded-xl mb-2 bg-gray-50 border border-gray-100"
                    >
                      <p className="text-xs font-semibold text-gray-800 mb-1 line-clamp-2">
                        {quiz.title}
                      </p>
                      <p className="text-xs text-gray-400 mb-2">
                        {quiz.questions?.length} questions · {quiz.passingScore}% to pass
                      </p>

                      {quiz.hasPassed ? (
                        <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                          <CheckCircle size={12} /> Passed
                        </span>
                      ) : (
                        <Link
                          to={`/quiz/${quiz._id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700 bg-primary-50 hover:bg-primary-100 px-2.5 py-1 rounded-lg transition-all"
                        >
                          <Play size={10} /> Attempt Quiz
                        </Link>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <div className="bg-black w-full flex-shrink-0">
            {activeLecture?.videoUrl ? (
              <video
                ref={videoRef}
                key={activeLecture._id}
                src={activeLecture.videoUrl}
                controls
                className="w-full max-h-[60vh] object-contain"
                onTimeUpdate={handleTimeUpdate}
                controlsList="nodownload"
                onContextMenu={(e) => e.preventDefault()}
              />
            ) : (
              <div className="aspect-video flex items-center justify-center bg-gray-800">
                <div className="text-center">
                  <BookOpen size={40} className="text-gray-600 mx-auto mb-2" />
                  <p className="text-gray-500 text-sm">No video available</p>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white flex-1 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <button
                onClick={() => prevLecture && setActiveLecture(prevLecture)}
                disabled={!prevLecture}
                className="flex items-center gap-1.5 text-sm btn-secondary disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={15} /> Previous
              </button>

              <span className="text-xs text-gray-400 font-medium">
                {currentIndex + 1} / {lectures.length}
              </span>

              <button
                onClick={() => nextLecture && setActiveLecture(nextLecture)}
                disabled={!nextLecture}
                className="flex items-center gap-1.5 text-sm btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next <ChevronRight size={15} />
              </button>
            </div>

            <div className="flex items-start justify-between gap-4 mb-3">
              <h2 className="text-xl font-bold text-gray-900">
                {activeLecture?.title}
              </h2>

              {isCompleted(activeLecture?._id || '') && (
                <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2.5 py-1 rounded-full flex-shrink-0 font-medium border border-green-100">
                  <CheckCircle size={12} /> Completed
                </span>
              )}
            </div>

            {activeLecture?.description && (
              <p className="text-gray-600 text-sm leading-relaxed mb-5">
                {activeLecture.description}
              </p>
            )}

            {activeLecture?.resources?.length > 0 && (
              <div className="mb-5 p-4 bg-gray-50 rounded-xl border border-gray-100">
                <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Download size={14} /> Lecture Resources
                </h3>

                <div className="space-y-2">
                  {activeLecture.resources.map((r, i) => (
                    <a
                      key={i}
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 hover:underline"
                    >
                      <Download size={13} className="flex-shrink-0" />
                      {r.name}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {quizzes.length > 0 && (
              <div className="mb-5">
                <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <FileQuestion size={14} /> Course Quizzes
                </h3>

                <div className="space-y-2">
                  {quizzes.map((quiz) => (
                    <div
                      key={quiz._id}
                      className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {quiz.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {quiz.questions?.length} questions · {quiz.passingScore}% to pass
                          {quiz.hasPassed && (
                            <span className="text-green-600 ml-2 font-medium">
                              ✓ Passed
                            </span>
                          )}
                          {quiz.bestScore !== null && !quiz.hasPassed && (
                            <span className="text-gray-400 ml-2">
                              Best: {quiz.bestScore}%
                            </span>
                          )}
                        </p>
                      </div>

                      <Link
                        to={`/quiz/${quiz._id}`}
                        className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                          quiz.hasPassed
                            ? 'bg-green-50 text-green-700 hover:bg-green-100'
                            : 'btn-primary'
                        }`}
                      >
                        <Play size={11} />
                        {quiz.hasPassed ? 'Retake' : 'Attempt'}
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {completionPct === 100 && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Award size={24} className="text-green-600" />
                </div>

                <div className="flex-1">
                  <p className="font-bold text-green-800 mb-0.5">
                    Course Completed! 🎉
                  </p>
                  <p className="text-green-700 text-sm">
                    Your certificate has been generated.
                  </p>
                </div>

                <Link
                  to="/certificates"
                  className="btn-primary text-sm flex-shrink-0"
                >
                  View Certificate
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}