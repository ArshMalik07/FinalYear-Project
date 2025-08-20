import React, { useEffect, useState } from 'react'
import { api } from '@/api/client'
import { Loader2 } from 'lucide-react'

interface User {
  id: string
  fullName: string
  email: string
  role: string
  isActive?: boolean
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<Record<string, number> | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [roleFilter, setRoleFilter] = useState<string>('')
  const roles = ['admin', 'doctor', 'patient', 'store', 'diagnostic']

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, usersRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/users', { params: roleFilter ? { role: roleFilter } : {} })
        ])
        setStats(statsRes.data)
        setUsers(usersRes.data)
      } catch (err) {
        setError('Failed to load dashboard data')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [roleFilter])

  const refreshUsers = async () => {
    const res = await api.get('/admin/users', { params: roleFilter ? { role: roleFilter } : {} })
    setUsers(res.data)
  }

  const toggleActive = async (user: User) => {
    await api.put(`/admin/users/${user.id}/status`, { isActive: !user.isActive })
    await refreshUsers()
  }

  const changeRole = async (user: User, newRole: string) => {
    await api.put(`/admin/users/${user.id}/role`, { role: newRole })
    await refreshUsers()
  }

  const deleteUser = async (user: User) => {
    if (!confirm(`Delete user ${user.fullName}? This cannot be undone.`)) return
    await api.delete(`/admin/users/${user.id}`)
    await refreshUsers()
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-60">
        <Loader2 className="animate-spin h-8 w-8 text-gray-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 bg-red-100 text-red-700 rounded">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Stats */}
      {stats && (
        <div>
          <h2 className="text-lg font-semibold mb-4">Overview</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(stats).map(([key, value]) => (
              <div
                key={key}
                className="bg-white rounded-xl shadow hover:shadow-md transition p-5"
              >
                <div className="text-xs uppercase text-gray-500">{key}</div>
                <div className="text-2xl font-bold text-gray-800 mt-1">
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Users</h2>
          <div className="flex items-center gap-2">
            <select aria-label="Filter by role" className="border rounded p-2 text-sm" value={roleFilter} onChange={(e)=>setRoleFilter(e.target.value)}>
              <option value="">All roles</option>
              {roles.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <button onClick={refreshUsers} className="px-3 py-2 text-sm rounded border bg-white">Refresh</button>
          </div>
        </div>
        <div className="overflow-x-auto bg-white rounded-xl shadow">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-gray-600">Name</th>
                <th className="px-4 py-2 text-left text-gray-600">Email</th>
                <th className="px-4 py-2 text-left text-gray-600">Role</th>
                <th className="px-4 py-2 text-left text-gray-600">Status</th>
                <th className="px-4 py-2 text-left text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.length > 0 ? (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium">{u.fullName}</td>
                    <td className="px-4 py-2 text-gray-600">{u.email}</td>
                    <td className="px-4 py-2">
                      <select aria-label={`Change role for ${u.fullName}`} className="border rounded p-1 text-xs" value={u.role} onChange={(e)=>changeRole(u, e.target.value)}>
                        {roles.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-700'}`}>{u.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <button onClick={()=>toggleActive(u)} className="px-2 py-1 text-xs rounded border bg-white">{u.isActive ? 'Deactivate' : 'Activate'}</button>
                        <button onClick={()=>deleteUser(u)} className="px-2 py-1 text-xs rounded bg-red-600 text-white">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-4 text-center text-gray-500"
                  >
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
