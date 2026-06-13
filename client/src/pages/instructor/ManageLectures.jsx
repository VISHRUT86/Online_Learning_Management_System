import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../../api/axios'
import Spinner from '../../components/ui/Spinner'
import Modal from '../../components/ui/Modal'
import { Upload, Trash2, Edit, Plus, GripVertical, Loader } from 'lucide-react'
import toast from 'react-hot-toast'

export default function ManageLectures() {
  const { id: courseId } = useParams()

  const [course,      setCourse]      = useState(null)
  const [lectures,    setLectures]    = useState([])
  const [loading,     setLoading]     = useState(true)
  const [showAdd,     setShowAdd]     = useState(false)
  const [uploading,   setUploading]   = useState(false)
  const [deleteId,    setDeleteId]    = useState(null)
  const [deleting,    setDeleting]    = useState(false)

  const [form, setForm] = useState({
    title: '', description: '', order: '', isFreePreview: false,
  })
  const [videoFile, setVideoFile] = useState(null)

  useEffect(() => {
    Promise.all([
      api.get(`/courses/${courseId}`),
      api.get(`/lectures/course/${courseId}`),
    ]).then(([courseRes, lectureRes]) => {
      setCourse(courseRes.data.course)
      setLectures(lectureRes.data.lectures || [])
    }).catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false))
  }, [courseId])

  const handleAddLecture = async (e) => {
    e.preventDefault()
    if (!videoFile) return toast.error('Please select a video file')

    setUploading(true)
    const fd = new FormData()
    fd.append('title',         form.title)
    fd.append('description',   form.description)
    fd.append('order',         form.order || lectures.length + 1)
    fd.append('isFreePreview', form.isFreePreview)
    fd.append('video',         videoFile)

    try {
      const { data } = await api.post(`/lectures/course/${courseId}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          const pct = Math.round((e.loaded * 100) / e.total)
          // Could show progress here
        },
      })
      setLectures((prev) => [...prev, data.lecture])
      setShowAdd(false)
      setForm({ title: '', description: '', order: '', isFreePreview: false })
      setVideoFile(null)
      toast.success('Lecture added successfully!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await api.delete(`/lectures/${deleteId}`)
      setLectures((prev) => prev.filter((l) => l._id !== deleteId))
      setDeleteId(null)
      toast.success('Lecture deleted')
    } catch {
      toast.error('Delete failed')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <Spinner center />

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-heading">Manage Lectures</h1>
          <p className="text-sm text-gray-500 line-clamp-1">
            {course?.title}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/instructor/courses/${courseId}/quiz`} className="btn-secondary text-sm">
            Add Quiz
          </Link>
          <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Add Lecture
          </button>
        </div>
      </div>

      {lectures.length === 0 ? (
        <div className="section-card text-center py-16">
          <Upload size={48} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-900 mb-2">No lectures yet</h3>
          <button onClick={() => setShowAdd(true)} className="btn-primary">
            Add First Lecture
          </button>
        </div>
      ) : (
        <div className="section-card p-0 overflow-hidden">
          {lectures.map((lecture, idx) => (
            <div key={lecture._id}
              className="flex items-center gap-3 px-4 py-3 border-b border-gray-50
                         last:border-b-0 hover:bg-gray-50">
              <GripVertical size={16} className="text-gray-300 flex-shrink-0" />
              <div className="w-6 h-6 rounded-full bg-primary-50 flex items-center
                              justify-center text-primary-600 text-xs font-bold flex-shrink-0">
                {idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {lecture.title}
                </p>
                <div className="flex items-center gap-3 mt-0.5">
                  {lecture.isFreePreview && (
                    <span className="badge-success text-xs">Free Preview</span>
                  )}
                  {lecture.duration > 0 && (
                    <span className="text-xs text-gray-400">
                      {Math.floor(lecture.duration / 60)}:
                      {String(lecture.duration % 60).padStart(2, '0')}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setDeleteId(lecture._id)}
                className="p-1.5 text-gray-400 hover:text-red-600
                           hover:bg-red-50 rounded-lg transition-all"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add Lecture Modal */}
      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)}
             title="Add New Lecture" size="md">
        <form onSubmit={handleAddLecture} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Lecture Title *
            </label>
            <input type="text" className="input-field" placeholder="Introduction to..."
                   value={form.title}
                   onChange={(e) => setForm({ ...form, title: e.target.value })}
                   required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Description
            </label>
            <textarea className="input-field resize-none" rows={3}
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Video File * (MP4, WebM — max 500MB)
            </label>
            <input type="file" accept="video/*"
                   onChange={(e) => setVideoFile(e.target.files[0])}
                   className="block w-full text-sm text-gray-500 file:mr-4 file:py-2
                              file:px-4 file:rounded-lg file:border-0 file:text-sm
                              file:font-medium file:bg-primary-50 file:text-primary-700
                              hover:file:bg-primary-100"
                   required />
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="freePreview" checked={form.isFreePreview}
                   onChange={(e) =>
                     setForm({ ...form, isFreePreview: e.target.checked })}
                   className="rounded text-primary-600" />
            <label htmlFor="freePreview" className="text-sm text-gray-700">
              Mark as free preview (visible without enrollment)
            </label>
          </div>

          {uploading && (
            <div className="bg-primary-50 rounded-lg p-3 text-sm text-primary-700
                            flex items-center gap-2">
              <Loader size={14} className="animate-spin" />
              Uploading video to Cloudinary... Please wait
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowAdd(false)}
              className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={uploading} className="btn-primary flex-1">
              {uploading ? 'Uploading...' : 'Add Lecture'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)}
             title="Delete Lecture" size="sm">
        <p className="text-gray-600 text-sm mb-6">
          Are you sure? This will delete the lecture and its video from Cloudinary.
        </p>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setDeleteId(null)} className="btn-secondary">
            Cancel
          </button>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger">
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  )
}