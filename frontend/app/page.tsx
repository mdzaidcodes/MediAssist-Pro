'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Users, 
  Activity, 
  FileText, 
  Plus,
  Search,
  TrendingUp
} from 'lucide-react'
import Link from 'next/link'
import { usePatientStore } from '@/store/patientStore'
import PatientCard from '@/components/PatientCard'
import StatsCard from '@/components/StatsCard'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import PatientSelectionModal from '@/components/PatientSelectionModal'

function HomeContent() {
  const { patients, loading, fetchPatients } = usePatientStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedAction, setSelectedAction] = useState<'consultation' | 'documents' | null>(null)

  useEffect(() => {
    fetchPatients()
  }, [fetchPatients])

  const handleActionClick = (action: 'consultation' | 'documents') => {
    setSelectedAction(action)
    setModalOpen(true)
  }

  const filteredPatients = patients.filter(patient =>
    `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <>
      <Navbar />
      <div className="min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-primary-900 mb-2">
            MediAssist Pro
          </h1>
          <p className="text-primary-700 text-lg">
            AI-Powered Medical Assistant for Healthcare Professionals
          </p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatsCard
            icon={<Users className="w-8 h-8" />}
            title="Total Patients"
            value={patients.length}
            color="bg-gradient-to-br from-primary-400 to-primary-600"
          />
          <StatsCard
            icon={<Activity className="w-8 h-8" />}
            title="Active Sessions"
            value={patients.filter(p => p.id).length}
            color="bg-gradient-to-br from-emerald-400 to-emerald-600"
          />
          <StatsCard
            icon={<FileText className="w-8 h-8" />}
            title="Documents"
            value={0}
            color="bg-gradient-to-br from-medical-sage to-medical-forest"
          />
        </div>

        {/* Action Bar */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-primary-500 w-5 h-5" />
            <input
              type="text"
              placeholder="Search patients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-primary-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition-all"
            />
          </div>
          <Link href="/patients/new">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold px-6 py-3 rounded-xl shadow-lg"
            >
              <Plus className="w-5 h-5" />
              New Patient
            </motion.button>
          </Link>
        </div>

        {/* Patients Grid */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-primary-900 mb-4">
            Recent Patients
          </h2>
          
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-200 border-t-primary-600"></div>
            </div>
          ) : filteredPatients.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-card rounded-xl p-12 text-center"
            >
              <Users className="w-20 h-20 text-primary-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-primary-900 mb-2">
                No Patients Found
              </h3>
              <p className="text-primary-600 mb-6">
                {searchTerm ? 'Try adjusting your search' : 'Get started by adding your first patient'}
              </p>
              {!searchTerm && (
                <Link href="/patients/new">
                  <button className="btn-primary">
                    Add First Patient
                  </button>
                </Link>
              )}
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPatients.map((patient, index) => (
                <PatientCard key={patient.id} patient={patient} index={index} />
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card rounded-xl p-6"
        >
          <h2 className="text-xl font-bold text-primary-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link href="/patients/new">
              <div className="card-hover p-6">
                <Users className="w-10 h-10 text-primary-600 mb-3" />
                <h3 className="font-semibold text-primary-900 mb-1">New Patient</h3>
                <p className="text-sm text-primary-600">Register a new patient</p>
              </div>
            </Link>
            <button
              onClick={() => handleActionClick('consultation')}
              className="card-hover p-6 text-left w-full"
            >
              <Activity className="w-10 h-10 text-primary-600 mb-3" />
              <h3 className="font-semibold text-primary-900 mb-1">Start Consultation</h3>
              <p className="text-sm text-primary-600">Begin a new session</p>
            </button>
            <button
              onClick={() => handleActionClick('documents')}
              className="card-hover p-6 text-left w-full"
            >
              <FileText className="w-10 h-10 text-primary-600 mb-3" />
              <h3 className="font-semibold text-primary-900 mb-1">Upload Documents</h3>
              <p className="text-sm text-primary-600">Add medical files</p>
            </button>
          </div>
        </motion.div>
        </div>
      </div>

      {/* Patient Selection Modal */}
      <PatientSelectionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        action={selectedAction}
      />
    </>
  )
}

export default function Home() {
  return (
    <ProtectedRoute>
      <HomeContent />
    </ProtectedRoute>
  )
}

