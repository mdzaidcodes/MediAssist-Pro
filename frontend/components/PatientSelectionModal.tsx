'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, Plus, User } from 'lucide-react'
import { usePatientStore, Patient } from '@/store/patientStore'
import { useRouter } from 'next/navigation'

interface PatientSelectionModalProps {
  isOpen: boolean
  onClose: () => void
  action: 'consultation' | 'documents' | null
}

export default function PatientSelectionModal({ isOpen, onClose, action }: PatientSelectionModalProps) {
  const router = useRouter()
  const { patients, fetchPatients } = usePatientStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen) {
      fetchPatients()
    }
  }, [isOpen, fetchPatients])

  const filteredPatients = patients.filter(patient =>
    `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handlePatientSelect = (patient: Patient) => {
    setLoading(true)
    
    if (action === 'consultation') {
      router.push(`/patients/${patient.id}`)
    } else if (action === 'documents') {
      router.push(`/patients/${patient.id}?tab=documents`)
    }
    
    onClose()
  }

  const handleCreateNewPatient = () => {
    // Store the intended action in sessionStorage
    if (action) {
      sessionStorage.setItem('returnAction', action)
    }
    router.push('/patients/new')
    onClose()
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[80vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-primary-100">
            <div>
              <h2 className="text-2xl font-bold text-primary-900">
                {action === 'consultation' ? 'Select Patient for Consultation' : 'Select Patient for Documents'}
              </h2>
              <p className="text-sm text-primary-600 mt-1">
                Choose a patient or create a new one
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-primary-100 rounded-lg transition-colors"
            >
              <X className="w-6 h-6 text-primary-600" />
            </button>
          </div>

          {/* Search and Create New */}
          <div className="p-6 border-b border-primary-100">
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-primary-500 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search patients..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-primary-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition-all"
                  autoFocus
                />
              </div>
              <button
                onClick={handleCreateNewPatient}
                className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold px-6 py-3 rounded-xl shadow-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-5 h-5" />
                New Patient
              </button>
            </div>
          </div>

          {/* Patient List */}
          <div className="flex-1 overflow-y-auto p-6">
            {filteredPatients.length === 0 ? (
              <div className="text-center py-12">
                <User className="w-16 h-16 text-primary-300 mx-auto mb-4" />
                <p className="text-primary-600">
                  {searchTerm ? 'No patients found matching your search' : 'No patients available'}
                </p>
                <button
                  onClick={handleCreateNewPatient}
                  className="mt-4 text-primary-600 hover:text-primary-800 font-semibold"
                >
                  Create your first patient
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {filteredPatients.map((patient) => (
                  <motion.button
                    key={patient.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handlePatientSelect(patient)}
                    disabled={loading}
                    className="text-left p-4 rounded-xl border-2 border-primary-200 hover:border-primary-500 hover:bg-primary-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-lg">
                        {patient.first_name[0]}{patient.last_name[0]}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-primary-900 text-lg">
                          {patient.first_name} {patient.last_name}
                        </h3>
                        <div className="flex items-center gap-4 mt-1 text-sm text-primary-600">
                          <span>{patient.age} years</span>
                          {patient.gender && <span>• {patient.gender}</span>}
                          {patient.phone && <span>• {patient.phone}</span>}
                        </div>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

