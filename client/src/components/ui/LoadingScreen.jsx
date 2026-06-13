import { GraduationCap } from 'lucide-react'

export default function LoadingScreen({ message = 'Loading...' }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center
                    bg-gray-50 gap-4">
      <div className="w-14 h-14 bg-primary-600 rounded-2xl flex items-center
                      justify-center shadow-lg">
        <GraduationCap size={28} className="text-white" />
      </div>
      <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600
                      rounded-full animate-spin" />
      <p className="text-sm text-gray-400">{message}</p>
    </div>
  )
}