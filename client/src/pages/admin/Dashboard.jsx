import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import Spinner from '../../components/ui/Spinner'
import {
  Users, BookOpen, Award, TrendingUp,
  GraduationCap, Clock, CheckCircle, XCircle
} from 'lucide-react'

export default function AdminDashboard() {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/admin/analytics')
      .then(({ data }) => setData(data))
      .finally(() => setLoading(false))
  }, [])

  const handleApprove = async (courseId) => {
    await api.put(`/admin/courses/${courseId}/approve`)
    setData((prev) => ({
      ...prev,
      pendingCoursesList: prev.pendingCoursesList.filter((c) => c._id !== courseId),
      stats: { ...prev.stats, pendingCourses: prev.stats.pendingCourses - 1 },
    }))
  }

  const handleReject = async (courseId) => {
    await api.put(`/admin/courses/${courseId}/reject`, { reason: 'Needs revision' })
    setData((prev) => ({
      ...prev,
      pendingCoursesList: prev.pendingCoursesList.filter((c) => c._id !== courseId),
    }))
  }

  if (loading) return <Spinner center />
  if (!data)   return null

  const { stats, recentEnrollments, topCourses, pendingCoursesList } = data

  const statCards = [
    { label: 'Total Users',    value: stats.totalUsers,      icon: Users,        color: 'bg-blue-50 text-blue-600' },
    { label: 'Total Courses',  value: stats.totalCourses,    icon: BookOpen,     color: 'bg-purple-50 text-purple-600' },
    { label: 'Enrollments',    value: stats.totalEnrollments, icon: GraduationCap, color: 'bg-green-50 text-green-600' },
    { label: 'Certificates',   value: stats.totalCertificates, icon: Award,      color: 'bg-yellow-50 text-yellow-600' },
    { label: 'Revenue',        value: `₹${stats.totalRevenue}`, icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Pending Courses', value: stats.pendingCourses,  icon: Clock,       color: 'bg-orange-50 text-orange-600' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-heading">Admin Dashboard</h1>
        <p className="page-subheading">Platform overview and management</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="section-card">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center
                             mb-3 ${color}`}>
              <Icon size={18} />
            </div>
            <p className="text-xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5 leading-tight">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Pending Approvals */}
        <div className="section-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Pending Approvals</h2>
            <Link to="/admin/courses?status=pending"
              className="text-xs text-primary-600 hover:underline">
              View all
            </Link>
          </div>
          {pendingCoursesList.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">
              No courses pending review
            </p>
          ) : (
            <div className="space-y-3">
              {pendingCoursesList.slice(0, 5).map((course) => (
                <div key={course._id}
                  className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {course.title}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      by {course.instructor?.name} · {course.category}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(course.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleApprove(course._id)}
                      className="p-1.5 bg-green-100 text-green-600 rounded-lg
                                 hover:bg-green-200 transition-colors"
                      title="Approve"
                    >
                      <CheckCircle size={14} />
                    </button>
                    <button
                      onClick={() => handleReject(course._id)}
                      className="p-1.5 bg-red-100 text-red-600 rounded-lg
                                 hover:bg-red-200 transition-colors"
                      title="Reject"
                    >
                      <XCircle size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Enrollments */}
        <div className="section-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Recent Enrollments</h2>
          </div>
          <div className="space-y-3">
            {recentEnrollments.map((e) => (
              <div key={e._id} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center
                                justify-center text-primary-700 text-xs font-bold flex-shrink-0">
                  {e.student?.name?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {e.student?.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {e.course?.title}
                  </p>
                </div>
                <span className="text-xs text-gray-400 flex-shrink-0">
                  {new Date(e.enrolledAt).toLocaleDateString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Courses */}
      <div className="section-card">
        <h2 className="font-semibold text-gray-900 mb-4">Top Courses by Enrollment</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {['Course', 'Category', 'Instructor', 'Students', 'Rating'].map((h) => (
                  <th key={h} className="text-left py-2 px-3 text-xs font-semibold
                                          text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topCourses.map((c) => (
                <tr key={c._id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2.5 px-3 font-medium text-gray-900 max-w-[200px]
                                  truncate">
                    {c.title}
                  </td>
                  <td className="py-2.5 px-3 text-gray-500">{c.category}</td>
                  <td className="py-2.5 px-3 text-gray-500">{c.instructor?.name}</td>
                  <td className="py-2.5 px-3 text-gray-700 font-medium">
                    {c.enrollmentCount}
                  </td>
                  <td className="py-2.5 px-3">
                    {c.rating > 0 ? (
                      <span className="flex items-center gap-1 text-yellow-600">
                        ⭐ {c.rating}
                      </span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}