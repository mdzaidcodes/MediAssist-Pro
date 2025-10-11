'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  User,
  Activity,
  FileText,
  Upload,
  Mic,
  MessageSquare,
  Calendar,
  Phone,
  Mail,
  AlertCircle,
  Download,
  Eye
} from 'lucide-react'
import Link from 'next/link'
import { usePatientStore, Conversation } from '@/store/patientStore'
import ConsultationPanel from '@/components/ConsultationPanel'
import DocumentUpload from '@/components/DocumentUpload'
import Navbar from '@/components/Navbar'
import axios from 'axios'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface Document {
  id: number
  filename: string
  file_type: string
  uploaded_at: string
  ai_analysis?: string
}

export default function PatientDetail() {
  const params = useParams()
  const router = useRouter()
  const patientId = parseInt(params.id as string)
  const { currentPatient, fetchPatient, loading } = usePatientStore()
  const [activeTab, setActiveTab] = useState<'overview' | 'consultation' | 'documents'>('overview')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [loadingConversations, setLoadingConversations] = useState(false)
  const [loadingDocuments, setLoadingDocuments] = useState(false)
  const [selectedConsultation, setSelectedConsultation] = useState<Conversation | null>(null)

  useEffect(() => {
    fetchPatient(patientId)
    fetchConversations()
    fetchDocuments()
  }, [patientId, fetchPatient])

  const fetchConversations = async () => {
    setLoadingConversations(true)
    try {
      const response = await axios.get(`${API_BASE_URL}/api/conversations/patient/${patientId}`)
      setConversations(response.data)
    } catch (error) {
      console.error('Error fetching conversations:', error)
    } finally {
      setLoadingConversations(false)
    }
  }

  const fetchDocuments = async () => {
    setLoadingDocuments(true)
    try {
      const response = await axios.get(`${API_BASE_URL}/api/documents/patient/${patientId}`)
      setDocuments(response.data)
    } catch (error) {
      console.error('Error fetching documents:', error)
    } finally {
      setLoadingDocuments(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleConsultationClick = (consultation: Conversation) => {
    setSelectedConsultation(consultation)
    setActiveTab('consultation')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-200 border-t-primary-600"></div>
      </div>
    )
  }

  if (!currentPatient) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-primary-900 mb-2">Patient Not Found</h2>
          <Link href="/">
            <button className="btn-primary mt-4">Back to Dashboard</button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <Link href="/">
            <button className="flex items-center gap-2 text-primary-700 hover:text-primary-900 mb-4">
              <ArrowLeft className="w-5 h-5" />
              Back to Dashboard
            </button>
          </Link>
        </motion.div>

        {/* Patient Header Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-xl p-6 mb-6"
        >
          <div className="flex items-start gap-6">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-4xl font-bold flex-shrink-0">
              {currentPatient.first_name[0]}{currentPatient.last_name[0]}
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-primary-900 mb-2">
                {currentPatient.first_name} {currentPatient.last_name}
              </h1>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-primary-600">Age:</span>
                  <span className="ml-2 font-semibold text-primary-900">{currentPatient.age} years</span>
                </div>
                <div>
                  <span className="text-primary-600">Gender:</span>
                  <span className="ml-2 font-semibold text-primary-900">{currentPatient.gender || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-primary-600">Blood Type:</span>
                  <span className="ml-2 font-semibold text-primary-900">{currentPatient.blood_type || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-primary-600">Weight:</span>
                  <span className="ml-2 font-semibold text-primary-900">{currentPatient.weight ? `${currentPatient.weight} kg` : 'N/A'}</span>
                </div>
              </div>
              
              {/* Contact Info */}
              <div className="flex flex-wrap gap-4 mt-4">
                {currentPatient.phone && (
                  <div className="flex items-center gap-2 text-sm text-primary-700">
                    <Phone className="w-4 h-4" />
                    {currentPatient.phone}
                  </div>
                )}
                {currentPatient.email && (
                  <div className="flex items-center gap-2 text-sm text-primary-700">
                    <Mail className="w-4 h-4" />
                    {currentPatient.email}
                  </div>
                )}
              </div>

              {/* Allergies Warning */}
              {currentPatient.allergies && currentPatient.allergies.length > 0 && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2 text-red-800 font-semibold mb-1">
                    <AlertCircle className="w-5 h-5" />
                    Allergies
                  </div>
                  <div className="text-sm text-red-700">
                    {currentPatient.allergies.join(', ')}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'overview'
                ? 'bg-primary-600 text-white shadow-lg'
                : 'bg-white text-primary-700 hover:bg-primary-50'
            }`}
          >
            <User className="w-5 h-5" />
            Overview
          </button>
          <button
            onClick={() => setActiveTab('consultation')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'consultation'
                ? 'bg-primary-600 text-white shadow-lg'
                : 'bg-white text-primary-700 hover:bg-primary-50'
            }`}
          >
            <Mic className="w-5 h-5" />
            Consultation
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'documents'
                ? 'bg-primary-600 text-white shadow-lg'
                : 'bg-white text-primary-700 hover:bg-primary-50'
            }`}
          >
            <FileText className="w-5 h-5" />
            Documents
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {/* Medical Information */}
            <div className="glass-card rounded-xl p-6">
              <h2 className="text-xl font-bold text-primary-900 mb-4">Medical Information</h2>
              <div className="space-y-3">
                <div>
                  <span className="text-sm text-primary-600">Height:</span>
                  <p className="font-semibold text-primary-900">
                    {currentPatient.height ? `${currentPatient.height} cm` : 'Not specified'}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-primary-600">Chronic Conditions:</span>
                  <p className="font-semibold text-primary-900">
                    {currentPatient.chronic_conditions && currentPatient.chronic_conditions.length > 0
                      ? currentPatient.chronic_conditions.join(', ')
                      : 'None'}
                  </p>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="glass-card rounded-xl p-6">
              <h2 className="text-xl font-bold text-primary-900 mb-4">Recent Activity</h2>
              <div className="space-y-3">
                {loadingConversations ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-200 border-t-primary-600"></div>
                  </div>
                ) : conversations.length === 0 ? (
                  <p className="text-sm text-primary-600">No consultations yet</p>
                ) : (
                  conversations.slice(0, 5).map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => handleConsultationClick(conv)}
                      className="w-full p-3 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-primary-900 text-sm">
                          {conv.status === 'completed' ? 'Consultation' : 'In Progress'}
                        </span>
                        <span className="text-xs text-primary-600">
                          {formatDate(conv.created_at)}
                        </span>
                      </div>
                      {conv.symptoms && conv.symptoms.length > 0 && (
                        <p className="text-xs text-primary-700">
                          Symptoms: {conv.symptoms.slice(0, 3).join(', ')}
                          {conv.symptoms.length > 3 && '...'}
                        </p>
                      )}
                      {conv.final_diagnosis && (
                        <p className="text-xs text-primary-800 mt-1 font-medium">
                          {conv.final_diagnosis.substring(0, 80)}
                          {conv.final_diagnosis.length > 80 && '...'}
                        </p>
                      )}
                      <p className="text-xs text-primary-500 mt-1">Click to view details →</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'consultation' && (
          <ConsultationPanel 
            patient={currentPatient} 
            onConsultationSaved={fetchConversations}
            existingConsultation={selectedConsultation}
            onClearConsultation={() => setSelectedConsultation(null)}
          />
        )}

        {activeTab === 'documents' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            {/* Document Upload */}
            <DocumentUpload 
              patientId={patientId} 
              conversationId={null}
              onUploadComplete={fetchDocuments}
            />

            {/* Documents List */}
            <div className="glass-card rounded-xl p-6">
              <h2 className="text-xl font-bold text-primary-900 mb-4">Uploaded Documents</h2>
              {loadingDocuments ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600"></div>
                </div>
              ) : documents.length === 0 ? (
                <p className="text-primary-600 text-center py-8">No documents uploaded yet</p>
              ) : (
                <div className="space-y-3">
                  {documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-4 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors">
                      <div className="flex items-center gap-3 flex-1">
                        <FileText className="w-8 h-8 text-primary-600" />
                        <div className="flex-1">
                          <h3 className="font-semibold text-primary-900">{doc.filename}</h3>
                          <div className="flex items-center gap-3 text-xs text-primary-600 mt-1">
                            <span>{doc.file_type || 'Unknown type'}</span>
                            <span>•</span>
                            <span>{formatDate(doc.uploaded_at)}</span>
                          </div>
                          {doc.ai_analysis && (
                            <p className="text-xs text-primary-700 mt-1">
                              ✓ AI analysis available
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => window.open(`${API_BASE_URL}/uploads/${doc.filename}`, '_blank')}
                          className="p-2 text-primary-600 hover:bg-primary-200 rounded-lg transition-colors"
                          title="View document"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                        <a
                          href={`${API_BASE_URL}/uploads/${doc.filename}`}
                          download={doc.filename}
                          className="p-2 text-primary-600 hover:bg-primary-200 rounded-lg transition-colors"
                          title="Download document"
                        >
                          <Download className="w-5 h-5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
      </div>
    </>
  )
}

