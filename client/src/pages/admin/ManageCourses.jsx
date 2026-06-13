import { useEffect, useState } from 'react'
import api from '../../api/axios'
import Spinner from '../../components/ui/Spinner'
import Modal from '../../components/ui/Modal'
import { Search, CheckCircle, XCircle, Trash2, BookOpen } from 'lucide-react'
import toast from 'react-hot-toast'

const STATUS_BADGE = {
  published: 'badge-success',
  pending:   'badge-warning',
  rejected:  'badge-danger',
  draft:     'badge-info',
}

export default function ManageCourses() {
  const [courses,      setCourses]      = useState([])
  const [total,        setTotal]        = useState(0)
  const [loading,      setLoading]      = useState(true)
  const [search,       setSearch]       = useState('')
  const [status,       setStatus]       = useState('')
  const [page,         setPage]         = useState(1)
  const [pages,        setPages]        = useState(1)
  const [rejectModal,  setRejectModal]  = useState({ open: false, courseId: null, reason: '' })
  const [deleteId,     setDeleteId]     = useState(null)
  const [deleting,     setDeleting]     = useState(false)

  const fetchCourses = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 10 })
      if (search) params.append('search', search)
      if (status) params.append('status', status)
      const { data } = await api.get(`/admin/courses?${params}`)
      setCourses(data.courses)
      setTotal(data.total)
      setPages(data.pages)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchCourses() }, [page, status])

  const handleApprove = async (courseId) => {
    try {
      await api.put(`/admin/courses/${courseId}/approve`)
      toast.success('Course approved and published!')
      fetchCourses()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed')
    }
  }

  const handleReject = async () => {
    try {
      await api.put(`/admin/courses/${rejectModal.courseId}/reject`, {
        reason: rejectModal.reason,
      })
      toast.success('Course rejected. Instructor notified.')
      setRejectModal({ open: false, courseId: null, reason: '' })
      fetchCourses()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed')
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await api.delete(`/admin/courses/${deleteId}`)
      toast.success('Course deleted')
      setDeleteId(null)
      fetchCourses()
    } catch {
      toast.error('Delete failed')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <h1 className="page-heading">Manage Courses</h1>
      <p className="page-subheading">{total} total courses</p>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <form
          onSubmit={(e) => { e.preventDefault(); setPage(1); fetchCourses() }}
          className="flex gap-2 flex-1"
        >
          <div className="relative flex-1">
            <Search size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" className="input-field pl-9"
                   placeholder="Search courses..."
                   value={search}
                   onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary px-4">Search</button>
        </form>
        <select className="input-field w-full sm:w-40" value={status}
                onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="published">Published</option>
          <option value="rejected">Rejected</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {loading ? <Spinner center /> : (
        <>
          <div className="section-card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    {['Course', 'Instructor', 'Category', 'Price', 'Status', 'Actions'].map((h) => (
                      <th key={h} className="text-left py-3 px-4 text-xs font-semibold
                                              text-gray-500 uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course) => (
                    <tr key={course._id}
                      className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {course.thumbnail ? (
                            <img src={course.thumbnail} alt=""
                              className="w-10 h-7 object-cover rounded flex-shrink-0" />
                          ) : (
                            <div className="w-10 h-7 bg-gray-100 rounded flex items-center
                                            justify-center flex-shrink-0">
                              <BookOpen size={12} className="text-gray-300" />
                            </div>
                          )}
                          <p className="font-medium text-gray-900 max-w-[180px] truncate">
                            {course.title}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {course.instructor?.name}
                      </td>
                      <td className="py-3 px-4 text-gray-500">{course.category}</td>
                      <td className="py-3 px-4 text-gray-600">
                        {course.price === 0 ? (
                          <span className="text-green-600 font-medium">Free</span>
                        ) : `₹${course.price}`}
                      </td>
                      <td className="py-3 px-4">
                        <span className={STATUS_BADGE[course.status] || 'badge-info'}>
                          {course.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          {course.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApprove(course._id)}
                                className="p-1.5 text-gray-400 hover:text-green-600
                                           hover:bg-green-50 rounded-lg transition-all"
                                title="Approve"
                              >
                                <CheckCircle size={15} />
                              </button>
                              <button
                                onClick={() =>
                                  setRejectModal({ open: true, courseId: course._id, reason: '' })
                                }
                                className="p-1.5 text-gray-400 hover:text-orange-600
                                           hover:bg-orange-50 rounded-lg transition-all"
                                title="Reject"
                              >
                                <XCircle size={15} />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setDeleteId(course._id)}
                            className="p-1.5 text-gray-400 hover:text-red-600
                                       hover:bg-red-50 rounded-lg transition-all"
                            title="Delete"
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

          {pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-5">
              <button onClick={() => setPage((p) => p - 1)} disabled={page === 1}
                className="btn-secondary px-3 py-2 text-sm disabled:opacity-40">
                Previous
              </button>
              <span className="text-sm text-gray-500">Page {page} of {pages}</span>
              <button onClick={() => setPage((p) => p + 1)} disabled={page === pages}
                className="btn-secondary px-3 py-2 text-sm disabled:opacity-40">
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Reject Modal */}
      <Modal isOpen={rejectModal.open}
             onClose={() => setRejectModal({ open: false, courseId: null, reason: '' })}
             title="Reject Course" size="sm">
        <p className="text-sm text-gray-600 mb-3">
          Provide a reason for rejection (optional — will be emailed to instructor):
        </p>
        <textarea
          className="input-field resize-none mb-5" rows={3}
          placeholder="e.g. Please add more lectures before resubmitting..."
          value={rejectModal.reason}
          onChange={(e) =>
            setRejectModal((prev) => ({ ...prev, reason: e.target.value }))}
        />
        <div className="flex gap-3 justify-end">
          <button
            onClick={() => setRejectModal({ open: false, courseId: null, reason: '' })}
            className="btn-secondary">Cancel</button>
          <button onClick={handleReject} className="btn-danger">Reject Course</button>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)}
             title="Delete Course" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Permanently delete this course including all lectures, enrollments and progress?
        </p>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger">
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  )
}