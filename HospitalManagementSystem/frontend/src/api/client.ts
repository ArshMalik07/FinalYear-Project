import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api'

export const api = axios.create({ baseURL })

api.interceptors.request.use((config: any) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}) 

// Unified error handling
api.interceptors.response.use(
  (res) => res,
  (error) => {
    // Normalize error message
    const msg = error?.response?.data?.message || error?.message || 'Request failed'
    return Promise.reject(new Error(msg))
  }
)