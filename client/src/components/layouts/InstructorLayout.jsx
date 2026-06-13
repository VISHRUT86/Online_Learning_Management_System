import { useState } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logoutUser } from '../../features/auth/authSlice'
import {
  LayoutDashboard, BookOpen, PlusCircle,
  GraduationCap, LogOut, Menu, X, ChevronRight,
} from 'lucide-react'

const NAV_LINKS = [
  {
    to:    '/instructor/dashboard',
    icon:  LayoutDashboard,
    label: 'Dashboard',
    // Active for dashboard itself AND all course sub-pages
    matchPaths: ['/instructor/dashboard', '/instructor/courses'],
  },
  {
    to:    '/instructor/courses/create',
    icon:  PlusCircle,
    label: 'Create Course',
    matchPaths: ['/instructor/courses/create'],
  },
]

export default function InstructorLayout() {
  const dispatch   = useDispatch()
  const navigate   = useNavigate()
  const location   = useLocation()
  const { user }   = useSelector((s) => s.auth)
  const [open, setOpen] = useState(false)

  const handleLogout = async () => {
    await dispatch(logoutUser())
    navigate('/login')
  }

  const isLinkActive = (link) => {
    return link.matchPaths.some((path) => {
      // Exact match for create page
      if (path === '/instructor/courses/create') {
        return location.pathname === path
      }
      // Dashboard also matches /instructor/courses/* (but NOT /create)
      if (path === '/instructor/courses') {
        return (
          location.pathname.startsWith('/instructor/courses') &&
          location.pathname !== '/instructor/courses/create'
        )
      }
      return location.pathname === path || location.pathname.startsWith(path + '/')
    })
  }

  const currentPageTitle = () => {
    const path = location.pathname
    if (path === '/instructor/dashboard')           return 'Dashboard'
    if (path === '/instructor/courses/create')      return 'Create Course'
    if (path.includes('/edit'))                     return 'Edit Course'
    if (path.includes('/lectures'))                 return 'Manage Lectures'
    if (path.includes('/quiz'))                     return 'Add Quiz'
    if (path.includes('/students'))                 return 'Student Reports'
    return 'Instructor Panel'
  }

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
        <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
          <GraduationCap size={18} className="text-white" />
        </div>
        <div>
          <span className="font-bold text-gray-900 text-sm block">LMS Platform</span>
          <span className="text-xs text-gray-400">Instructor Panel</span>
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3 px-2 py-2 bg-gray-50 rounded-xl">
          <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center
                          justify-center text-primary-700 font-semibold text-sm
                          flex-shrink-0 overflow-hidden">
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              user?.name?.charAt(0).toUpperCase()
            )}
          </div>
          <div className="overflow-hidden flex-1">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {user?.name}
            </p>
            <p className="text-xs text-gray-400 truncate">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-4 py-4 space-y-1">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider
                      px-3 mb-2">
          Menu
        </p>
        {NAV_LINKS.map(({ to, icon: Icon, label, matchPaths }) => {
          const active = isLinkActive({ matchPaths })
          return (
            <button
              key={to}
              onClick={() => { navigate(to); setOpen(false) }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
                           text-sm font-medium transition-all duration-150 group ${
                active
                  ? 'bg-primary-600 text-white shadow-sm shadow-primary-200'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Icon size={17} className="flex-shrink-0" />
              <span className="flex-1 text-left">{label}</span>
              {active && <ChevronRight size={14} className="opacity-70" />}
            </button>
          )
        })}
      </nav>

      {/* Bottom links */}
      <div className="px-4 py-4 border-t border-gray-100 space-y-1">
        <button
          onClick={() => { navigate('/courses'); setOpen(false) }}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl
                     text-sm font-medium text-gray-500 hover:bg-gray-100
                     hover:text-gray-700 transition-all"
        >
          <BookOpen size={17} />
          View Course Catalog
        </button>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl
                     text-sm font-medium text-red-500 hover:bg-red-50
                     hover:text-red-700 transition-all"
        >
          <LogOut size={17} />
          Logout
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-gray-50">

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r
                         border-gray-100 flex-shrink-0">
        <Sidebar />
      </aside>

      {/* Mobile sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-100
        flex flex-col lg:hidden
        transform transition-transform duration-300 ease-in-out
        ${open ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <Sidebar />
      </aside>

      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <header className="bg-white border-b border-gray-100 px-4 sm:px-6 py-4
                            flex items-center gap-4 sticky top-0 z-30">
          <button
            onClick={() => setOpen(true)}
            className="lg:hidden p-2 text-gray-500 hover:text-gray-700
                       hover:bg-gray-100 rounded-lg transition-all"
          >
            <Menu size={20} />
          </button>

          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-400 hidden sm:block">Instructor</span>
            <ChevronRight size={14} className="text-gray-300 hidden sm:block" />
            <span className="font-semibold text-gray-900">{currentPageTitle()}</span>
          </div>

          {/* Right side */}
          <div className="ml-auto flex items-center gap-3">
            <NavLink
              to="/instructor/courses/create"
              className="hidden sm:flex items-center gap-1.5 text-xs font-medium
                         text-primary-600 hover:text-primary-700 bg-primary-50
                         hover:bg-primary-100 px-3 py-1.5 rounded-lg transition-all"
            >
              <PlusCircle size={13} />
              New Course
            </NavLink>
            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center
                            justify-center text-primary-700 text-sm font-semibold
                            overflow-hidden flex-shrink-0">
              {user?.avatar ? (
                <img src={user.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase()
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}