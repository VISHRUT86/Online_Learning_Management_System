import { Link } from 'react-router-dom'
import { ShieldX } from 'lucide-react'

export default function Unauthorized() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="text-center">
        <ShieldX size={64} className="text-red-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-gray-500 mb-8">
          You don't have permission to access this page.
        </p>
        <Link to="/" className="btn-primary">Go Home</Link>
      </div>
    </div>
  )
}