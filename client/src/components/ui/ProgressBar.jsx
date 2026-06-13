export default function ProgressBar({ percentage = 0, showLabel = true, size = 'md', color = 'primary' }) {
  const heights  = { sm: 'h-1.5', md: 'h-2.5', lg: 'h-4' }
  const colors   = {
    primary: 'bg-primary-600',
    green:   'bg-green-500',
    yellow:  'bg-yellow-500',
    red:     'bg-red-500',
  }

  return (
    <div className="w-full">
      <div className={`w-full bg-gray-100 rounded-full overflow-hidden ${heights[size]}`}>
        <div
          className={`${heights[size]} ${colors[color]} rounded-full transition-all duration-500`}
          style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
        />
      </div>
      {showLabel && (
        <p className="text-xs text-gray-500 mt-1">{percentage}% complete</p>
      )}
    </div>
  )
}