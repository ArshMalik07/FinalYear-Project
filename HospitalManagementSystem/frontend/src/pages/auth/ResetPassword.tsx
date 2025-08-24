import React, { useEffect, useState } from 'react'
import { api } from '@/api/client'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'

const ResetPassword: React.FC = () => {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) setError('Invalid reset link')
  }, [token])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    if (password.length < 6) { setError('Password must be at least 6 characters'); return }
    if (password !== confirm) { setError('Passwords do not match'); return }
    setLoading(true)
    setError(null)
    try {
      await api.post('/auth/reset-password', { token, password })
      setDone(true)
      setTimeout(() => navigate('/login'), 1500)
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to reset password. The link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-xl shadow p-6">
        <h1 className="text-xl font-semibold mb-4">Reset Password</h1>
        {!token ? (
          <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded">
            Invalid or missing token. Request a new link from the <Link className="text-indigo-600" to="/forgot-password">Forgot Password</Link> page.
          </div>
        ) : done ? (
          <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded">
            Your password has been reset. Redirecting to login…
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Enter new password"
              className="w-full border p-3 rounded"
              aria-label="New password"
            />
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={6}
              placeholder="Confirm new password"
              className="w-full border p-3 rounded"
              aria-label="Confirm password"
            />
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-2 rounded">{error}</div>
            )}
            <button
              disabled={loading}
              className="w-full px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Saving…' : 'Set new password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default ResetPassword
