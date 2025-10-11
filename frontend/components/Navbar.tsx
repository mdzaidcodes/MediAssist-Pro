'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { LogOut, User, Settings } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useRouter } from 'next/navigation'

export default function Navbar() {
  const { user, logout } = useAuthStore()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  // Don't render anything until mounted (prevents hydration error)
  if (!mounted || !user) return null

  return (
    <nav className="bg-white border-b border-primary-200 px-6 py-4 mb-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold">
            {user.username[0].toUpperCase()}
          </div>
          <div>
            <h2 className="font-semibold text-primary-900">
              {user.full_name || user.username}
            </h2>
            <p className="text-sm text-primary-600 capitalize">{user.role}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="btn-icon"
            title="Settings"
          >
            <Settings className="w-5 h-5 text-primary-700" />
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </motion.button>
        </div>
      </div>
    </nav>
  )
}

