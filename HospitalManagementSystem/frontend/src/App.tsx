import React from 'react'
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import ProtectedRoute from '@/components/ProtectedRoute'
import LoginPage from '@/pages/LoginPage'
import ForgotPassword from '@/pages/auth/ForgotPassword'
import ResetPassword from '@/pages/auth/ResetPassword'
import RegisterPage from '@/pages/RegisterPage'
import ApplicationDashboard from '@/pages/ApplicationDashboard'
import PatientDashboard from '@/pages/dashboards/PatientDashboard'
import DoctorDashboard from '@/pages/dashboards/DoctorDashboard'
import StoreDashboard from '@/pages/dashboards/StoreDashboard'
import DiagnosticDashboard from '@/pages/dashboards/DiagnosticDashboard'
import AdminDashboard from '@/pages/dashboards/AdminDashboard'
import { useSelector, useDispatch } from 'react-redux'
import type { RootState } from '@/store'
import { logout } from '@/features/auth/authSlice'

const Home: React.FC = () => {
  const { user } = useSelector((s: RootState) => s.auth)
  if (!user) return <Navigate to="/login" replace />
  const redirect: Record<string, string> = {
    patient: '/patient',
    doctor: '/doctor',
    store: '/store',
    diagnostic: '/diagnostic',
    admin: '/admin',
  }
  return <Navigate to={redirect[user.role]} replace />
}

const Navbar: React.FC = () => {
  const dispatch = useDispatch()
  const { user } = useSelector((s: RootState) => s.auth)
  const navigate = useNavigate()
  return (
    <div className="w-full border-b bg-white">
      <div className="max-w-6xl mx-auto flex items-center justify-between p-3">
        <Link to="/" className="font-semibold">HMS</Link>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              {/* Role-aware navigation */}
              <div className="hidden md:flex items-center gap-3 text-sm">
                {user.role === 'admin' ? (
                  <>
                    <Link to="/admin" className="hover:underline">Admin</Link>
                    <Link to="/patient" className="hover:underline">Patient</Link>
                    <Link to="/doctor" className="hover:underline">Doctor</Link>
                    <Link to="/store" className="hover:underline">Store</Link>
                    <Link to="/diagnostic" className="hover:underline">Diagnostic</Link>
                  </>
                ) : (
                  <>
                    {user.role === 'patient' && <Link to="/patient" className="hover:underline">Patient</Link>}
                    {user.role === 'doctor' && <Link to="/doctor" className="hover:underline">Doctor</Link>}
                    {user.role === 'store' && <Link to="/store" className="hover:underline">Store</Link>}
                    {user.role === 'diagnostic' && <Link to="/diagnostic" className="hover:underline">Diagnostic</Link>}
                  </>
                )}
              </div>
              <span className="text-sm text-gray-600">{user.fullName} ({user.role})</span>
              <button className="px-3 py-1.5 rounded bg-gray-900 text-white text-sm" onClick={() => { dispatch(logout()); navigate('/login') }}>Logout</button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="px-3 py-1.5 rounded bg-gray-900 text-white text-sm">Login</Link>
              <Link to="/register" className="px-3 py-1.5 rounded bg-indigo-600 text-white text-sm">Register</Link>
              <Link to="/forgot-password" className="px-3 py-1.5 rounded bg-gray-900 text-white text-sm">Forgot Password</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const App: React.FC = () => {
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-6xl mx-auto p-4">
        <Routes>
          <Route path="/" element={<ApplicationDashboard />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/patient" element={<ProtectedRoute roles={['patient']}><PatientDashboard /></ProtectedRoute>} />
          <Route path="/doctor" element={<ProtectedRoute roles={['doctor']}><DoctorDashboard /></ProtectedRoute>} />
          <Route path="/store" element={<ProtectedRoute roles={['store', 'admin']}><StoreDashboard /></ProtectedRoute>} />
          <Route path="/diagnostic" element={<ProtectedRoute roles={['diagnostic', 'doctor', 'patient']}><DiagnosticDashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  )
}

export default App 