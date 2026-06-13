import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { forgotPassword } from '../../features/auth/authSlice'
import { GraduationCap, Loader, ArrowLeft } from 'lucide-react'

export default function ForgotPassword() {
  const dispatch = useDispatch()
  const { loading } = useSelector((s) => s.auth)
  const [email,   setEmail]   = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = await dispatch(forgotPassword(email))
    if (forgotPassword.fulfilled.match(result)) setSuccess(true)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-indigo-100
                    flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center
                          justify-center mx-auto mb-3">
            <GraduationCap size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Forgot Password</h1>
          <p className="text-gray-500 text-sm mt-1">
            Enter your email and we'll send a reset link
          </p>
        </div>

        {success ? (
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center
                            justify-center mx-auto mb-4">
              <span className="text-3xl">✉️</span>
            </div>
            <p className="text-gray-600 text-sm mb-6">
              Reset link sent to <strong>{email}</strong>.
              Check your inbox.
            </p>
            <Link to="/login" className="btn-primary w-full inline-block text-center">
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Email address
              </label>
              <input
                type="email"
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader size={16} className="animate-spin" />
                  Sending...
                </span>
              ) : 'Send Reset Link'}
            </button>
            <Link
              to="/login"
              className="flex items-center justify-center gap-1.5 text-sm
                         text-gray-500 hover:text-gray-700 mt-2"
            >
              <ArrowLeft size={14} />
              Back to Login
            </Link>
          </form>
        )}
      </div>
    </div>
  )
}