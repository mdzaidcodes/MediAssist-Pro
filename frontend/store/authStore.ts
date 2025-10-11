import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import axios from 'axios'
import { showSuccess, showError } from '@/utils/swal'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export interface User {
  id: number
  email: string
  username: string
  full_name?: string
  role: string
  is_active: boolean
  is_verified: boolean
  created_at: string
  last_login?: string
}

interface AuthStore {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  loading: boolean
  
  // Actions
  login: (username: string, password: string) => Promise<boolean>
  register: (data: any) => Promise<boolean>
  logout: () => void
  checkAuth: () => Promise<void>
  updateProfile: (data: any) => Promise<void>
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      loading: false,

      login: async (username: string, password: string) => {
        set({ loading: true })
        try {
          const formData = new FormData()
          formData.append('username', username)
          formData.append('password', password)

          const response = await axios.post(
            `${API_BASE_URL}/api/auth/login`,
            formData,
            {
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
              }
            }
          )

          const { access_token, user } = response.data

          set({
            token: access_token,
            user: user,
            isAuthenticated: true,
            loading: false
          })

          // Set default authorization header
          axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`

          showSuccess(`Welcome back, ${user.username}!`, 'Login Successful')
          return true
        } catch (error: any) {
          console.error('Login error:', error)
          const message = error.response?.data?.detail || 'Login failed'
          showError(message, 'Login Failed')
          set({ loading: false })
          return false
        }
      },

      register: async (data: any) => {
        set({ loading: true })
        try {
          const response = await axios.post(`${API_BASE_URL}/api/auth/register`, data)

          showSuccess('Registration successful! Please login.', 'Account Created')
          set({ loading: false })
          return true
        } catch (error: any) {
          console.error('Registration error:', error)
          const message = error.response?.data?.detail || 'Registration failed'
          showError(message, 'Registration Failed')
          set({ loading: false })
          return false
        }
      },

      logout: () => {
        // Call logout endpoint
        const token = get().token
        if (token) {
          axios.post(`${API_BASE_URL}/api/auth/logout`, {}, {
            headers: { 'Authorization': `Bearer ${token}` }
          }).catch(err => console.error('Logout error:', err))
        }

        // Clear axios default header
        delete axios.defaults.headers.common['Authorization']

        // Clear state
        set({
          user: null,
          token: null,
          isAuthenticated: false
        })

        showSuccess('Logged out successfully!', 'Goodbye')
      },

      checkAuth: async () => {
        const token = get().token
        
        if (!token) {
          set({ isAuthenticated: false, user: null })
          return
        }

        try {
          // Set authorization header
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`

          // Verify token by fetching user info
          const response = await axios.get(`${API_BASE_URL}/api/auth/me`)
          
          set({
            user: response.data,
            isAuthenticated: true
          })
        } catch (error) {
          console.error('Auth check failed:', error)
          // Token invalid, clear auth
          get().logout()
        }
      },

      updateProfile: async (data: any) => {
        const token = get().token
        
        if (!token) {
          showError('Not authenticated')
          return
        }

        try {
          const response = await axios.put(
            `${API_BASE_URL}/api/auth/me`,
            data,
            {
              headers: { 'Authorization': `Bearer ${token}` }
            }
          )

          set({ user: response.data })
          showSuccess('Profile updated successfully!')
        } catch (error: any) {
          console.error('Update profile error:', error)
          const message = error.response?.data?.detail || 'Update failed'
          showError(message, 'Update Failed')
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)

