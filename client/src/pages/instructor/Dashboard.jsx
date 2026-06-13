import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchMyCourses, deleteCourse } from '../../features/course/courseSlice'
import { BookOpen, Users, Plus, Edit, Trash2, Eye } from 'lucide-react'
import Spinner from '../../components/ui/Spinner'
import Modal from '../../components/ui/Modal'
import toast from 'react-hot-toast'

const STATUS_BADGE = {
  published: 'badge-success',
  pending:   'badge-warning',
  rejected:  'badge-danger',
  draft:     'badge-info',
}

export default function InstructorDashboard() {
  const dispatch  = useDispatch()
  const { myCourses, loading } = useSelector((s) => s.course)
  const [deleteId,  setDeleteId]  = useState(null)
  const [deleting,  setDeleting]  = useState(false)

  useEffect(() => { dispatch(fetchMyCourses()) }, [dispatch])

  const totalStudents = myCourses.reduce((sum, c) => sum + (c.enrollmentCount || 0), 0)

  const handleDelete = async () => {
    setDeleting(true)
    const result = await dispatch(deleteCourse(deleteId))
    if (deleteCourse.fulfilled.match(result)) {
      toast.success('Course deleted')
      setDeleteId(null)
    }
    setDeleting(false)
  }

  if (loading) return <Spinner center />

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-heading">My Courses</h1>
          <p className="page-subheading">
            Manage your courses and track student progress
          </p>
        </div>
        <Link to="/instructor/courses/create" className="btn-primary flex items-center gap-2">
          <Plus size={16} /> New Course
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Courses',  value: myCourses.length,                    icon: BookOpen },
          { label: 'Published',      value: myCourses.filter(c => c.status === 'published').length, icon: Eye },
          { label: 'Total Students', value: totalStudents,                        icon: Users },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="section-card flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center
                            justify-center flex-shrink-0">
              <Icon size={18} className="text-primary-600" />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Courses Table */}
      {myCourses.length === 0 ? (
        <div className="section-card text-center py-16">
          <BookOpen size={48} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-900 mb-2">No courses yet</h3>
          <p className="text-gray-500 text-sm mb-5">
            Create your first course to start teaching
          </p>
          <Link to="/instructor/courses/create" className="btn-primary">
            Create Course
          </Link>
        </div>
      ) : (
        <div className="section-card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-xs font-semibold
                                  text-gray-500 uppercase tracking-wide">
                    Course
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold
                                  text-gray-500 uppercase tracking-wide">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold
                                  text-gray-500 uppercase tracking-wide">
                    Students
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold
                                  text-gray-500 uppercase tracking-wide">
                    Price
                  </th>
                  <th className="text-right py-3 px-4 text-xs font-semibold
                                  text-gray-500 uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {myCourses.map((course) => (
                  <tr key={course._id}
                    className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {course.thumbnail ? (
                          <img src={course.thumbnail} alt=""
                            className="w-10 h-7 object-cover rounded" />
                        ) : (
                          <div className="w-10 h-7 bg-gray-100 rounded flex items-center
                                          justify-center">
                            <BookOpen size={12} className="text-gray-300" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900 line-clamp-1 max-w-[200px]">
                            {course.title}
                          </p>
                          <p className="text-xs text-gray-400">{course.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={STATUS_BADGE[course.status] || 'badge-info'}>
                        {course.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {course.enrollmentCount || 0}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {course.price === 0 ? (
                        <span className="text-green-600 font-medium">Free</span>
                      ) : `₹${course.price}`}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/instructor/courses/${course._id}/edit`}
                          className="p-1.5 text-gray-400 hover:text-primary-600
                                     hover:bg-primary-50 rounded-lg transition-all"
                        >
                          <Edit size={15} />
                        </Link>
                        <Link
                          to={`/instructor/courses/${course._id}/lectures`}
                          className="p-1.5 text-gray-400 hover:text-primary-600
                                     hover:bg-primary-50 rounded-lg transition-all"
                        >
                          <BookOpen size={15} />
                        </Link>
                        <Link
                          to={`/instructor/courses/${course._id}/students`}
                          className="p-1.5 text-gray-400 hover:text-primary-600
                                     hover:bg-primary-50 rounded-lg transition-all"
                        >
                          <Users size={15} />
                        </Link>
                        <button
                          onClick={() => setDeleteId(course._id)}
                          className="p-1.5 text-gray-400 hover:text-red-600
                                     hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <Modal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Course"
        size="sm"
      >
        <p className="text-gray-600 text-sm mb-6">
          Are you sure you want to delete this course? This will also delete
          all lectures and enrollments. This action cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setDeleteId(null)} className="btn-secondary">
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="btn-danger"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  )
}