import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchCourseById } from '../../features/course/courseSlice'
import { updateCourse } from '../../features/course/courseSlice'
import { Loader, Upload, X } from 'lucide-react'
import Spinner from '../../components/ui/Spinner'

const CATEGORIES = [
  'Programming', 'Design', 'Business', 'Marketing',
  'Photography', 'Music', 'Health', 'Language', 'Other',
]

export default function EditCourse() {
  const { id }    = useParams()
  const dispatch  = useDispatch()
  const navigate  = useNavigate()
  const { currentCourse: course, loading } = useSelector((s) => s.course)

  const [form, setForm] = useState({
    title: '', description: '', category: '', price: 0, tags: '',
  })
  const [thumbnail,        setThumbnail]        = useState(null)
  const [thumbnailPreview, setThumbnailPreview] = useState(null)

  useEffect(() => {
    dispatch(fetchCourseById(id))
  }, [id, dispatch])

  useEffect(() => {
    if (course) {
      setForm({
        title:       course.title       || '',
        description: course.description || '',
        category:    course.category    || '',
        price:       course.price       ?? 0,
        tags:        course.tags?.join(', ') || '',
      })
      setThumbnailPreview(course.thumbnail || null)
    }
  }, [course])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('title',       form.title)
    fd.append('description', form.description)
    fd.append('category',    form.category)
    fd.append('price',       form.price)
    if (form.tags) {
      fd.append('tags', JSON.stringify(
        form.tags.split(',').map((t) => t.trim()).filter(Boolean)
      ))
    }
    if (thumbnail) fd.append('thumbnail', thumbnail)

    const result = await dispatch(updateCourse({ id, formData: fd }))
    if (updateCourse.fulfilled.match(result)) {
      navigate('/instructor/dashboard')
    }
  }

  if (!course) return <Spinner center />

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="page-heading">Edit Course</h1>
      <p className="page-subheading">Update your course details</p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="section-card">
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Course Thumbnail
          </label>
          {thumbnailPreview ? (
            <div className="relative inline-block">
              <img src={thumbnailPreview} alt=""
                className="w-full max-w-xs aspect-video object-cover rounded-lg" />
              <button type="button"
                onClick={() => { setThumbnail(null); setThumbnailPreview(null) }}
                className="absolute top-2 right-2 w-6 h-6 bg-red-500 rounded-full
                           flex items-center justify-center text-white">
                <X size={12} />
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center w-full
                               aspect-video max-w-xs border-2 border-dashed
                               border-gray-300 rounded-lg cursor-pointer
                               hover:border-primary-400 transition-all">
              <Upload size={24} className="text-gray-400 mb-2" />
              <span className="text-sm text-gray-500">Upload new thumbnail</span>
              <input type="file" accept="image/*" className="hidden"
                onChange={(e) => {
                  const file = e.target.files[0]
                  if (!file) return
                  setThumbnail(file)
                  setThumbnailPreview(URL.createObjectURL(file))
                }} />
            </label>
          )}
        </div>

        <div className="section-card space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Title</label>
            <input type="text" className="input-field" value={form.title}
                   onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Description
            </label>
            <textarea className="input-field min-h-[120px] resize-y"
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })} required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Category
              </label>
              <select className="input-field" value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })} required>
                <option value="">Select</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Price (₹)
              </label>
              <input type="number" className="input-field" min="0" value={form.price}
                     onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Tags (comma separated)
            </label>
            <input type="text" className="input-field" value={form.tags}
                   onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={() => navigate('/instructor/dashboard')}
            className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary flex-1">
            {loading
              ? <span className="flex items-center justify-center gap-2">
                  <Loader size={16} className="animate-spin" /> Saving...
                </span>
              : 'Save Changes'
            }
          </button>
        </div>
      </form>
    </div>
  )
}