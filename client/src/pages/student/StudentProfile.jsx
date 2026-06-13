import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { updateProfile, changePassword } from '../../features/auth/authSlice'
import { Camera, Loader } from 'lucide-react'

export default function StudentProfile() {
  const dispatch     = useDispatch()
  const { user, loading } = useSelector((s) => s.auth)

  const [name,       setName]       = useState(user?.name || '')
  const [avatarFile, setAvatarFile] = useState(null)
  const [preview,    setPreview]    = useState(user?.avatar || '')

  const [passwords, setPasswords] = useState({
    currentPassword: '', newPassword: '',
  })

  const handleAvatarChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setAvatarFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const handleProfileSave = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('name', name)
    if (avatarFile) fd.append('avatar', avatarFile)
    dispatch(updateProfile(fd))
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    await dispatch(changePassword(passwords))
    setPasswords({ currentPassword: '', newPassword: '' })
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <h1 className="page-heading">My Profile</h1>

      {/* Profile Info */}
      <form onSubmit={handleProfileSave} className="section-card space-y-5">
        <h2 className="font-semibold text-gray-900">Profile Information</h2>

        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-primary-100 overflow-hidden
                            flex items-center justify-center">
              {preview ? (
                <img src={preview} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-primary-700">
                  {user?.name?.charAt(0)}
                </span>
              )}
            </div>
            <label className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary-600
                               rounded-full flex items-center justify-center
                               cursor-pointer hover:bg-primary-700 transition-colors">
              <Camera size={12} className="text-white" />
              <input type="file" accept="image/*" className="hidden"
                     onChange={handleAvatarChange} />
            </label>
          </div>
          <div>
            <p className="font-medium text-gray-900">{user?.name}</p>
            <p className="text-sm text-gray-500 capitalize">{user?.role}</p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Email
          </label>
          <input type="email" className="input-field bg-gray-50"
                 value={user?.email} disabled />
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading
            ? <span className="flex items-center gap-2">
                <Loader size={14} className="animate-spin" /> Saving...
              </span>
            : 'Save Changes'
          }
        </button>
      </form>

      {/* Change Password */}
      <form onSubmit={handlePasswordChange} className="section-card space-y-4">
        <h2 className="font-semibold text-gray-900">Change Password</h2>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Current Password
          </label>
          <input type="password" className="input-field"
                 value={passwords.currentPassword}
                 onChange={(e) =>
                   setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
                 }
                 required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            New Password
          </label>
          <input type="password" className="input-field"
                 placeholder="Min 6 characters with a number"
                 value={passwords.newPassword}
                 onChange={(e) =>
                   setPasswords((p) => ({ ...p, newPassword: e.target.value }))
                 }
                 required />
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  )
}