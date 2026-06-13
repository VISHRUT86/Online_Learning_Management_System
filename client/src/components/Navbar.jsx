import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logoutUser } from '../features/auth/authSlice'
import {
  GraduationCap, Menu, X, ChevronDown,
  BookOpen, LayoutDashboard, Award, LogOut, User
} from 'lucide-react'

export default function Navbar() {
  const dispatch   = useDispatch()
  const navigate   = useNavigate()
  const location   = useLocation()
  const { user }   = useSelector((s) => s.auth)
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropOpen, setDropOpen] = useState(false)

  const handleLogout = async () => {
    await dispatch(logoutUser())
    navigate('/login')
    setDropOpen(false)
  }

  const getDashboardLink = () => {
    if (user?.role === 'admin')      return '/admin/dashboard'
    if (user?.role === 'instructor') return '/instructor/dashboard'
    return '/my-learning'
  }

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <GraduationCap size={18} className="text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">LMS Platform</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/courses"
              className={`text-sm font-medium transition-colors ${
                location.pathname === '/courses'
                  ? 'text-primary-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Browse Courses
            </Link>

            {user ? (
              <div className="relative">
                <button
                  onClick={() => setDropOpen(!dropOpen)}
                  className="flex items-center gap-2 text-sm font-medium
                             text-gray-700 hover:text-gray-900"
                >
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center
                                  justify-center text-primary-700 font-semibold text-sm">
                    {user.avatar
                      ? <img src={user.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                      : user.name?.charAt(0).toUpperCase()
                    }
                  </div>
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown size={16} className={`transition-transform ${dropOpen ? 'rotate-180' : ''}`} />
                </button>

                {dropOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setDropOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl
                                    border border-gray-100 shadow-lg py-2 z-20">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
                        <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                      </div>
                      <Link
                        to={getDashboardLink()}
                        onClick={() => setDropOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm
                                   text-gray-700 hover:bg-gray-50"
                      >
                        <LayoutDashboard size={15} /> Dashboard
                      </Link>
                      {user.role === 'student' && (
                        <>
                          <Link
                            to="/my-learning"
                            onClick={() => setDropOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm
                                       text-gray-700 hover:bg-gray-50"
                          >
                            <BookOpen size={15} /> My Learning
                          </Link>
                          <Link
                            to="/certificates"
                            onClick={() => setDropOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm
                                       text-gray-700 hover:bg-gray-50"
                          >
                            <Award size={15} /> Certificates
                          </Link>
                        </>
                      )}
                      <Link
                        to="/profile"
                        onClick={() => setDropOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm
                                   text-gray-700 hover:bg-gray-50"
                      >
                        <User size={15} /> Profile
                      </Link>
                      <div className="border-t border-gray-100 mt-1 pt-1">
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-2.5 w-full px-4 py-2 text-sm
                                     text-red-600 hover:bg-red-50"
                        >
                          <LogOut size={15} /> Logout
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900">
                  Login
                </Link>
                <Link to="/register" className="btn-primary text-sm py-2 px-4">
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden text-gray-500 hover:text-gray-700"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-3">
          <Link
            to="/courses"
            onClick={() => setMenuOpen(false)}
            className="block text-sm text-gray-700 py-2"
          >
            Browse Courses
          </Link>
          {user ? (
            <>
              <Link to={getDashboardLink()} onClick={() => setMenuOpen(false)}
                className="block text-sm text-gray-700 py-2">Dashboard</Link>
              {user.role === 'student' && (
                <>
                  <Link to="/my-learning" onClick={() => setMenuOpen(false)}
                    className="block text-sm text-gray-700 py-2">My Learning</Link>
                  <Link to="/certificates" onClick={() => setMenuOpen(false)}
                    className="block text-sm text-gray-700 py-2">Certificates</Link>
                </>
              )}
              <Link to="/profile" onClick={() => setMenuOpen(false)}
                className="block text-sm text-gray-700 py-2">Profile</Link>
              <button
                onClick={handleLogout}
                className="block w-full text-left text-sm text-red-600 py-2"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)}
                className="block text-sm text-gray-700 py-2">Login</Link>
              <Link to="/register" onClick={() => setMenuOpen(false)}
                className="btn-primary block text-center text-sm">Get Started</Link>
            </>
          )}
        </div>
      )}
    </nav>
  )
}