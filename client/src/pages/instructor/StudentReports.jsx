import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../../api/axios'
import Spinner from '../../components/ui/Spinner'
import ProgressBar from '../../components/ui/ProgressBar'
import { Users, Award } from 'lucide-react'

export default function StudentReports() {
  const { id: courseId } = useParams()
  const [data,    setData]    = useState({ students: [], stats: null })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get(`/enrollment/students/${courseId}`),
      api.get(`/progress/course/${courseId}/instructor`),
    ]).then(([enrollRes, progressRes]) => {
      setData({
        students: enrollRes.data.students || [],
        stats:    progressRes.data.stats,
      })
    }).finally(() => setLoading(false))
  }, [courseId])

  if (loading) return <Spinner center />

  const { students, stats } = data

  return (
    <div>
      <h1 className="page-heading">Student Reports</h1>
      <p className="page-subheading">
        {students.length} enrolled student{students.length !== 1 ? 's' : ''}
      </p>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total',       value: stats.total },
            { label: 'Completed',   value: stats.completed },
            { label: 'In Progress', value: stats.inProgress },
            { label: 'Avg Completion', value: `${stats.avgCompletion}%` },
          ].map(({ label, value }) => (
            <div key={label} className="section-card text-center py-4">
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Students Table */}
      {students.length === 0 ? (
        <div className="section-card text-center py-16">
          <Users size={48} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-900">No students enrolled yet</h3>
        </div>
      ) : (
        <div className="section-card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  {['Student', 'Enrolled', 'Progress', 'Status'].map((h) => (
                    <th key={h} className="text-left py-3 px-4 text-xs font-semibold
                                            text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map(({ student, progress, enrolledAt }) => (
                  <tr key={student._id}
                    className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center
                                        justify-center text-primary-700 font-medium text-xs">
                          {student.avatar ? (
                            <img src={student.avatar} alt=""
                              className="w-8 h-8 rounded-full object-cover" />
                          ) : student.name?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{student.name}</p>
                          <p className="text-xs text-gray-400">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-500 text-xs">
                      {new Date(enrolledAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-4 w-48">
                      <ProgressBar
                        percentage={progress?.completionPercentage || 0}
                        size="sm"
                        showLabel={false}
                      />
                      <p className="text-xs text-gray-400 mt-1">
                        {progress?.completionPercentage || 0}%
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      {progress?.isCompleted ? (
                        <span className="badge-success flex items-center gap-1 w-fit">
                          <Award size={11} /> Done
                        </span>
                      ) : progress?.completionPercentage > 0 ? (
                        <span className="badge-warning">In Progress</span>
                      ) : (
                        <span className="badge-info">Not Started</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}