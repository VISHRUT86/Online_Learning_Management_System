import { useEffect, useState } from 'react'
import api from '../../api/axios'
import Spinner from '../../components/ui/Spinner'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart, Line,
  PieChart, Pie, Cell, Legend
} from 'recharts'

const COLORS = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export default function Analytics() {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/admin/analytics')
      .then(({ data }) => setData(data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner center />
  if (!data)   return null

  const { stats, monthlyEnrollments, monthlySignups, enrollmentByCategory } = data

  const enrollmentChartData = monthlyEnrollments.map((item) => ({
    name: `${MONTHS[item._id.month - 1]} ${item._id.year}`,
    enrollments: item.count,
    revenue: item.revenue || 0,
  }))

  const signupChartData = monthlySignups.map((item) => ({
    name: `${MONTHS[item._id.month - 1]}`,
    users: item.count,
  }))

  const categoryData = enrollmentByCategory.slice(0, 6).map((item) => ({
    name: item._id,
    value: item.totalEnrollments,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-heading">Analytics</h1>
        <p className="page-subheading">Platform performance and insights</p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue',        value: `₹${stats.totalRevenue}` },
          { label: 'New Users (Month)',     value: stats.newUsersThisMonth },
          { label: 'New Enrollments (Month)', value: stats.newEnrollmentsThisMonth },
          { label: 'Total Certificates',   value: stats.totalCertificates },
        ].map(({ label, value }) => (
          <div key={label} className="section-card text-center">
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Enrollment trend */}
      <div className="section-card">
        <h2 className="font-semibold text-gray-900 mb-5">
          Monthly Enrollments (Last 12 Months)
        </h2>
        {enrollmentChartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={enrollmentChartData}
                      margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="enrollments" fill="#4f46e5" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-center text-gray-400 py-10 text-sm">
            No enrollment data yet
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User signups */}
        <div className="section-card">
          <h2 className="font-semibold text-gray-900 mb-5">Monthly User Signups</h2>
          {signupChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={signupChartData}
                         margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="users" stroke="#4f46e5"
                      strokeWidth={2} dot={{ fill: '#4f46e5', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-gray-400 py-10 text-sm">No data yet</p>
          )}
        </div>

        {/* Enrollments by category */}
        <div className="section-card">
          <h2 className="font-semibold text-gray-900 mb-5">
            Enrollments by Category
          </h2>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%"
                     innerRadius={55} outerRadius={85}
                     paddingAngle={3} dataKey="value">
                  {categoryData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend
                  iconType="circle"
                  iconSize={10}
                  formatter={(value) => (
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-gray-400 py-10 text-sm">No data yet</p>
          )}
        </div>
      </div>

      {/* Role breakdown */}
      <div className="section-card">
        <h2 className="font-semibold text-gray-900 mb-4">User Breakdown</h2>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Students',    value: stats.totalStudents,    color: 'bg-blue-500' },
            { label: 'Instructors', value: stats.totalInstructors, color: 'bg-purple-500' },
            { label: 'Admins',      value: stats.totalAdmins,      color: 'bg-red-500' },
          ].map(({ label, value, color }) => (
            <div key={label} className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              <div className={`w-3 h-3 rounded-full ${color} flex-shrink-0`} />
              <div>
                <p className="font-bold text-gray-900 text-lg">{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}