import { useEffect, useState } from 'react'
import api from '../../api/axios'
import Spinner from '../../components/ui/Spinner'
import Modal from '../../components/ui/Modal'
import { Search, Trash2, Edit, Shield } from 'lucide-react'
import toast from 'react-hot-toast'

const ROLE_BADGE = {
  student:    'badge-info',
  instructor: 'badge-purple',
  admin:      'badge-danger',
}

export default function ManageUsers() {
  const [users,   setUsers]   = useState([])
  const [total,   setTotal]   = useState(0)
  const [loading, setLoading] = useState(true)
  const [search,  setSearch]  = useState('')
  const [role,    setRole]    = useState('')
  const [page,    setPage]    = useState(1)
  const [pages,   setPages]   = useState(1)

  const [roleModal, setRoleModal] = useState({ open: false, user: null, newRole: '' })
  const [deleteId,  setDeleteId]  = useState(null)
  const [deleting,  setDeleting]  = useState(false)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 10 })
      if (search) params.append('search', search)
      if (role)   params.append('role',   role)
      const { data } = await api.get(`/admin/users?${params}`)
      setUsers(data.users)
      setTotal(data.total)
      setPages(data.pages)
    } catch {
      toast.error('Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchUsers() }, [page, role])

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
    fetchUsers()
  }

  const handleRoleChange = async () => {
    try {
      await api.put(`/admin/users/${roleModal.user._id}/role`, { role: roleModal.newRole })
      toast.success('Role updated')
      setRoleModal({ open: false, user: null, newRole: '' })
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed')
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await api.delete(`/admin/users/${deleteId}`)
      toast.success('User deleted')
      setDeleteId(null)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <h1 className="page-heading">Manage Users</h1>
      <p className="page-subheading">{total} total users</p>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1">
          <div className="relative flex-1">
            <Search size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" className="input-field pl-9" placeholder="Search by name or email..."
                   value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary px-4">Search</button>
        </form>
        <select className="input-field w-full sm:w-40" value={role}
                onChange={(e) => { setRole(e.target.value); setPage(1) }}>
          <option value="">All Roles</option>
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {loading ? <Spinner center /> : (
        <>
          <div className="section-card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    {['User', 'Role', 'Verified', 'Joined', 'Actions'].map((h) => (
                      <th key={h} className="text-left py-3 px-4 text-xs font-semibold
                                              text-gray-500 uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user._id}
                      className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center
                                          justify-center text-primary-700 font-semibold text-xs
                                          flex-shrink-0">
                            {user.avatar ? (
                              <img src={user.avatar} alt=""
                                className="w-8 h-8 rounded-full object-cover" />
                            ) : user.name?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{user.name}</p>
                            <p className="text-xs text-gray-400">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={ROLE_BADGE[user.role] || 'badge-info'}>
                          {user.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {user.isEmailVerified ? (
                          <span className="badge-success">Verified</span>
                        ) : (
                          <span className="badge-warning">Pending</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-500 text-xs">
                        {new Date(user.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setRoleModal({ open: true, user, newRole: user.role })}
                            className="p-1.5 text-gray-400 hover:text-primary-600
                                       hover:bg-primary-50 rounded-lg transition-all"
                            title="Change Role"
                          >
                            <Shield size={14} />
                          </button>
                          <button
                            onClick={() => setDeleteId(user._id)}
                            className="p-1.5 text-gray-400 hover:text-red-600
                                       hover:bg-red-50 rounded-lg transition-all"
                            title="Delete User"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-5">
              <button onClick={() => setPage((p) => p - 1)} disabled={page === 1}
                className="btn-secondary px-3 py-2 text-sm disabled:opacity-40">
                Previous
              </button>
              <span className="text-sm text-gray-500">
                Page {page} of {pages}
              </span>
              <button onClick={() => setPage((p) => p + 1)} disabled={page === pages}
                className="btn-secondary px-3 py-2 text-sm disabled:opacity-40">
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Role Modal */}
      <Modal isOpen={roleModal.open} onClose={() => setRoleModal({ open: false, user: null, newRole: '' })}
             title="Change User Role" size="sm">
        <p className="text-sm text-gray-600 mb-4">
          Changing role for: <strong>{roleModal.user?.name}</strong>
        </p>
        <select className="input-field mb-5" value={roleModal.newRole}
                onChange={(e) => setRoleModal((prev) => ({ ...prev, newRole: e.target.value }))}>
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
          <option value="admin">Admin</option>
        </select>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setRoleModal({ open: false, user: null, newRole: '' })}
            className="btn-secondary">Cancel</button>
          <button onClick={handleRoleChange} className="btn-primary">Update Role</button>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)}
             title="Delete User" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Are you sure? This will permanently delete the user and all their data.
        </p>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger">
            {deleting ? 'Deleting...' : 'Delete User'}
          </button>
        </div>
      </Modal>
    </div>
  )
}