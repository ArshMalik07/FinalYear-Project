import { createSlice, PayloadAction } from '@reduxjs/toolkit'

type User = {
  id: string
  fullName: string
  email: string
  role: 'admin' | 'doctor' | 'patient' | 'store' | 'diagnostic'
  profile?: Record<string, unknown>
}

export type AuthState = {
  accessToken: string | null
  user: User | null
}

const initialState: AuthState = {
  accessToken: localStorage.getItem('accessToken'),
  user: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user') as string) : null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<{ accessToken: string; user: User }>) => {
      state.accessToken = action.payload.accessToken
      state.user = action.payload.user
      localStorage.setItem('accessToken', action.payload.accessToken)
      localStorage.setItem('user', JSON.stringify(action.payload.user))
    },
    logout: (state) => {
      state.accessToken = null
      state.user = null
      localStorage.removeItem('accessToken')
      localStorage.removeItem('user')
    },
  },
})

export const { setCredentials, logout } = authSlice.actions
export default authSlice.reducer 