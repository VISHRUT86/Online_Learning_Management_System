import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { createCourse } from '../../features/course/courseSlice'
import { Upload, X, Loader } from 'lucide-react'

const CATEGORIES = [
  'Programming', 'Design', 'Business', 'Marketing',
  'Photography', 'Music', 'Health', 'Language', 'Other',
]

export default function CreateCourse() {
  const dispatch  = useDispatch()
  const navigate  = useNavigate()
  const { loading } = useSelector((s) => s.course)

  const [form, setForm] = useState({
    title: '', description: '', category: '', price: 0, tags: '',
  })
  const [thumbnail,        setThumbnail]        = useState(null)
  const [thumbnailPreview, setThumbnailPreview] = useState(null)

  const handleThumbnail = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setThumbnail(file)
    setThumbnailPreview(URL.createObjectURL(file))
  }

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

    const result = await dispatch(createCourse(fd))
    if (createCourse.fulfilled.match(result)) {
      navigate('/instructor/dashboard')
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="page-heading">Create New Course</h1>
      <p className="page-subheading">
        Fill in the details below. Your course will be reviewed by admin before publishing.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Thumbnail */}
        <div className="section-card">
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Course Thumbnail
          </label>
          {thumbnailPreview ? (
            <div className="relative inline-block">
              <img src={thumbnailPreview} alt=""
                className="w-full max-w-xs aspect-video object-cover rounded-lg" />
              <button
                type="button"
                onClick={() => { setThumbnail(null); setThumbnailPreview(null) }}
                className="absolute top-2 right-2 w-6 h-6 bg-red-500 rounded-full
                           flex items-center justify-center text-white"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center w-full
                               aspect-video max-w-xs border-2 border-dashed
                               border-gray-300 rounded-lg cursor-pointer
                               hover:border-primary-400 hover:bg-primary-50
                               transition-all">
              <Upload size={24} className="text-gray-400 mb-2" />
              <span className="text-sm text-gray-500">Click to upload thumbnail</span>
              <span className="text-xs text-gray-400 mt-1">PNG, JPG, WebP (max 5MB)</span>
              <input type="file" accept="image/*" className="hidden"
                     onChange={handleThumbnail} />
            </label>
          )}
        </div>

        <div className="section-card space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Course Title *
            </label>
            <input type="text" className="input-field"
                   placeholder="e.g. Complete React JS Course 2024"
                   value={form.title}
                   onChange={(e) => setForm({ ...form, title: e.target.value })}
                   required />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Description *
            </label>
            <textarea
              className="input-field min-h-[120px] resize-y"
              placeholder="Describe what students will learn in this course..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Category *
              </label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                required
              >
                <option value="">Select category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Price (₹) — 0 for Free
              </label>
              <input type="number" className="input-field" min="0"
                     value={form.price}
                     onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Tags (comma separated)
            </label>
            <input type="text" className="input-field"
                   placeholder="react, javascript, frontend"
                   value={form.tags}
                   onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate('/instructor/dashboard')}
            className="btn-secondary flex-1"
          >
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn-primary flex-1">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader size={16} className="animate-spin" /> Creating...
              </span>
            ) : 'Create Course'}
          </button>
        </div>
      </form>
    </div>
  )
}