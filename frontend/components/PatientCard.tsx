'use client'

import { motion } from 'framer-motion'
import { User, Calendar, Activity } from 'lucide-react'
import Link from 'next/link'
import { Patient } from '@/store/patientStore'

interface PatientCardProps {
  patient: Patient
  index: number
}

export default function PatientCard({ patient, index }: PatientCardProps) {
  return (
    <Link href={`/patients/${patient.id}`}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 }}
        whileHover={{ scale: 1.03, y: -5 }}
        className="card p-6 cursor-pointer"
      >
        {/* Patient Avatar */}
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-2xl font-bold">
            {patient.first_name[0]}{patient.last_name[0]}
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-primary-900">
              {patient.first_name} {patient.last_name}
            </h3>
            <p className="text-sm text-primary-600">
              {patient.age} years • {patient.gender || 'N/A'}
            </p>
          </div>
        </div>

        {/* Patient Info */}
        <div className="space-y-2 text-sm">
          {patient.phone && (
            <div className="flex items-center gap-2 text-primary-700">
              <User className="w-4 h-4" />
              <span>{patient.phone}</span>
            </div>
          )}
          {patient.chronic_conditions && patient.chronic_conditions.length > 0 && (
            <div className="flex items-center gap-2 text-primary-700">
              <Activity className="w-4 h-4" />
              <span className="text-xs">
                {patient.chronic_conditions.slice(0, 2).join(', ')}
                {patient.chronic_conditions.length > 2 && ` +${patient.chronic_conditions.length - 2}`}
              </span>
            </div>
          )}
          <div className="flex items-center gap-2 text-primary-600 text-xs">
            <Calendar className="w-4 h-4" />
            <span>Added {new Date(patient.created_at).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Allergies Badge */}
        {patient.allergies && patient.allergies.length > 0 && (
          <div className="mt-3 pt-3 border-t border-primary-100">
            <span className="inline-block px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">
              ⚠️ {patient.allergies.length} Allerg{patient.allergies.length === 1 ? 'y' : 'ies'}
            </span>
          </div>
        )}
      </motion.div>
    </Link>
  )
}





