import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import api from '../../api/axios'
import { useState } from 'react'
import ProgressBar from '../../components/ui/ProgressBar'
import Spinner from '../../components/ui/Spinner'
import { BookOpen, Play, Award, Clock } from 'lucide-react'

export default function MyLearning() {
  const { user } = useSelector((s) => s.auth)
  const [enrollments, setEnrollments] = useState([])
  const [loading,     setLoading]     = useState(true)

  useEffect(() => {
    api.get('/enrollment/my')
      .then(({ data }) => setEnrollments(data.enrollments || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner center />

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="page-heading">My Learning</h1>
        <p className="page-subheading">
          {enrollments.length} course{enrollments.length !== 1 ? 's' : ''} enrolled
        </p>
      </div>

      {enrollments.length === 0 ? (
        <div className="text-center py-20 section-card">
          <BookOpen size={48} className="text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No courses yet
          </h3>
          <p className="text-gray-500 text-sm mb-6">
            Enroll in a course to start your learning journey
          </p>
          <Link to="/courses" className="btn-primary">Browse Courses</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrollments.map((enrollment) => {
            const { course, progress } = enrollment
            const pct = progress?.completionPercentage || 0

            return (
              <div key={enrollment._id} className="card overflow-hidden">
                {course.thumbnail && (
                  <img src={course.thumbnail} alt={course.title}
                    className="w-full aspect-video object-cover" />
                )}
                <div className="p-4">
                  <span className="badge-purple text-xs mb-2 inline-block">
                    {course.category}
                  </span>
                  <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-2">
                    {course.title}
                  </h3>
                  <p className="text-xs text-gray-500 mb-3">
                    by {course.instructor?.name}
                  </p>

                  <ProgressBar percentage={pct} size="sm" />

                  <div className="mt-3 flex items-center justify-between">
                    {progress?.isCompleted ? (
                      <span className="badge-success flex items-center gap-1">
                        <Award size={11} /> Completed
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">
                        {pct}% complete
                      </span>
                    )}
                    <Link
                      to={`/learn/${course._id}`}
                      className="flex items-center gap-1.5 text-xs font-medium
                                 text-primary-600 hover:text-primary-700"
                    >
                      <Play size={12} />
                      {pct === 0 ? 'Start' : pct === 100 ? 'Review' : 'Continue'}
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}