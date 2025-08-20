import { Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from '@/store'
import React from 'react'

type Props = {
  children: React.ReactNode
  roles?: Array<'admin' | 'doctor' | 'patient' | 'store' | 'diagnostic'>
}

const ProtectedRoute: React.FC<Props> = ({ children, roles }) => {
  const { user, accessToken } = useSelector((s: RootState) => s.auth)
  if (!accessToken || !user) {
    return <Navigate to="/login" replace />
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}

export default ProtectedRoute 