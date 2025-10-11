'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mic,
  Square,
  Send,
  Loader,
  CheckCircle,
  FileText,
  Activity,
  Pill,
  Lightbulb,
  Upload,
  Edit,
  MessageSquare,
  X,
  Plus
} from 'lucide-react'
import axios from 'axios'
import { showSuccess, showError, showWarning, showLoading } from '@/utils/swal'
import Swal from 'sweetalert2'
import { Patient, Conversation } from '@/store/patientStore'
import DocumentUpload from './DocumentUpload'
import AudioRecorder from './AudioRecorder'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface ConsultationPanelProps {
  patient: Patient
  onConsultationSaved?: () => void
  existingConsultation?: Conversation | null
  onClearConsultation?: () => void
}

type ConsultationMode = 'conversation' | 'manual'
type ConversationMessage = {
  role: 'doctor' | 'patient'
  text: string
  timestamp: Date
}

export default function ConsultationPanel({ patient, onConsultationSaved, existingConsultation, onClearConsultation }: ConsultationPanelProps) {
  // States
  const [conversationId, setConversationId] = useState<number | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [transcript, setTranscript] = useState('')
  
  // Manual mode states
  const [manualSymptoms, setManualSymptoms] = useState<string>('')
  const [manualDiagnosis, setManualDiagnosis] = useState('')
  const [manualMedicines, setManualMedicines] = useState<any[]>([
    { medicine: '', dosage: '', frequency: '', duration: '', notes: '' }
  ])
  const [manualTips, setManualTips] = useState<string[]>([''])
  
  const [loading, setLoading] = useState(false)
  const [autoGenerating, setAutoGenerating] = useState(false)

  // Track the latest request to ignore stale responses
  const latestRequestId = useRef(0)

  // Load existing consultation data when provided
  useEffect(() => {
    if (existingConsultation) {
      // Load all the saved data into the form
      if (existingConsultation.symptoms && existingConsultation.symptoms.length > 0) {
        setManualSymptoms(existingConsultation.symptoms.join(', '))
      }
      
      if (existingConsultation.final_diagnosis) {
        setManualDiagnosis(existingConsultation.final_diagnosis)
      }
      
      if (existingConsultation.prescribed_medicines && existingConsultation.prescribed_medicines.length > 0) {
        setManualMedicines(existingConsultation.prescribed_medicines)
      }
      
      if (existingConsultation.tips && existingConsultation.tips.length > 0) {
        setManualTips(existingConsultation.tips)
      }
      
      if (existingConsultation.transcript) {
        setTranscript(existingConsultation.transcript)
      }
      
      setConversationId(existingConsultation.id)
    }
  }, [existingConsultation])

  // Auto-generate diagnosis, medications, and tips from symptoms
  const autoGenerateFromSymptoms = async (symptomsArray: string[]) => {
    if (symptomsArray.length === 0) return
    
    // Increment request ID to track this as the latest request
    latestRequestId.current += 1
    const currentRequestId = latestRequestId.current
    
    setAutoGenerating(true)

    try {
      // If no conversation exists, create one first
      let currentConvId = conversationId
      if (!currentConvId) {
        const convResponse = await axios.post(`${API_BASE_URL}/api/conversations/`, {
          patient_id: patient.id,
          transcript: `Symptoms: ${symptomsArray.join(', ')}`
        })
        currentConvId = convResponse.data.id
        setConversationId(currentConvId)
      }

      const response = await axios.post(`${API_BASE_URL}/api/diagnosis/auto-generate-from-symptoms`, {
        conversation_id: currentConvId,
        symptoms: symptomsArray
      })

      // Only update state if this is still the latest request
      if (currentRequestId !== latestRequestId.current) {
        console.log('Ignoring stale response from previous request')
        return
      }

      const { diagnosis, medicines, tips } = response.data

      // Auto-populate diagnosis
      if (diagnosis) {
        setManualDiagnosis(diagnosis)
      }

      // Auto-populate medicines
      if (medicines && medicines.length > 0) {
        setManualMedicines(medicines.map((med: any) => ({
          medicine: med.medicine || '',
          dosage: med.dosage || '',
          frequency: med.frequency || '',
          duration: med.duration || '',
          notes: med.notes || ''
        })))
      }

      // Auto-populate tips
      if (tips && tips.length > 0) {
        setManualTips(tips)
      }

      showSuccess('All fields auto-generated successfully!', 'AI Assistance Complete')
    } catch (error) {
      // Only show error if this is still the latest request
      if (currentRequestId === latestRequestId.current) {
        console.error('Error auto-generating:', error)
        showError('Failed to auto-generate consultation details')
      }
    } finally {
      // Only stop loading if this is still the latest request
      if (currentRequestId === latestRequestId.current) {
        setAutoGenerating(false)
      }
    }
  }

  // Auto-generate when symptoms change (debounced)
  useEffect(() => {
    // Don't auto-generate if viewing an existing consultation
    if (existingConsultation) return

    // Only trigger if symptoms exist and are not empty
    const symptomsText = manualSymptoms.trim()
    if (!symptomsText) return

    // Set up a 2-second debounce
    const timer = setTimeout(() => {
      const symptomsArray = symptomsText.split(',').map(s => s.trim()).filter(s => s)
      if (symptomsArray.length > 0) {
        autoGenerateFromSymptoms(symptomsArray)
      }
    }, 2000) // Wait 2 seconds after user stops typing

    // Cleanup timer if symptoms change again before 2 seconds
    return () => clearTimeout(timer)
  }, [manualSymptoms, existingConsultation]) // Trigger whenever symptoms change

  // Handle transcription from audio recorder
  const handleTranscriptionComplete = async (transcriptText: string) => {
    setTranscript(transcriptText)
    setLoading(true)

    try {
      // Create conversation and extract symptoms
      const response = await axios.post(`${API_BASE_URL}/api/conversations/`, {
        patient_id: patient.id,
        transcript: transcriptText
      })

      const conversation = response.data
      setConversationId(conversation.id)
      
      // Auto-populate symptoms
      if (conversation.symptoms && conversation.symptoms.length > 0) {
        const symptomsText = conversation.symptoms.join(', ')
        setManualSymptoms(symptomsText)
        showSuccess('Symptoms extracted and populated!', 'Recording Complete')
        
        // Automatically generate diagnosis, medicines, and tips
        await autoGenerateFromSymptoms(conversation.symptoms)
      } else {
        showSuccess('Recording saved successfully!')
      }
    } catch (error) {
      console.error('Error processing recording:', error)
      showError('Failed to process recording')
    } finally {
      setLoading(false)
    }
  }

  // Save manual entry
  const saveManualEntry = async () => {
    if (!manualDiagnosis.trim()) {
      showWarning('Please enter a diagnosis')
      return
    }

    setLoading(true)
    try {
      let currentConvId = conversationId

      // If no conversation exists, create one
      if (!currentConvId) {
        const transcript = `Symptoms: ${manualSymptoms}\nDiagnosis: ${manualDiagnosis}`
        const convResponse = await axios.post(`${API_BASE_URL}/api/conversations/`, {
          patient_id: patient.id,
          transcript: transcript
        })
        currentConvId = convResponse.data.id
        setConversationId(currentConvId)
      }

      // Update conversation with all details
      await axios.put(`${API_BASE_URL}/api/conversations/${currentConvId}`, {
        symptoms: manualSymptoms.split(',').map(s => s.trim()).filter(s => s),
        final_diagnosis: manualDiagnosis,
        prescribed_medicines: manualMedicines.filter(med => med.medicine.trim() !== ''),
        tips: manualTips.filter(tip => tip.trim() !== ''),
        status: 'completed'
      })

      showSuccess('Consultation details saved successfully!')
      
      // Call the callback to refresh the consultations list
      if (onConsultationSaved) {
        onConsultationSaved()
      }
    } catch (error) {
      console.error('Error saving manual entry:', error)
      showError('Failed to save consultation')
    } finally {
      setLoading(false)
    }
  }

  // Add medicine field
  const addMedicineField = () => {
    setManualMedicines(prev => [...prev, { medicine: '', dosage: '', frequency: '', duration: '', notes: '' }])
  }

  // Remove medicine field
  const removeMedicineField = (index: number) => {
    setManualMedicines(prev => prev.filter((_, i) => i !== index))
  }

  // Update medicine field
  const updateMedicineField = (index: number, field: string, value: string) => {
    setManualMedicines(prev => prev.map((med, i) => 
      i === index ? { ...med, [field]: value } : med
    ))
  }

  // Add tip field
  const addTipField = () => {
    setManualTips(prev => [...prev, ''])
  }

  // Remove tip field
  const removeTipField = (index: number) => {
    setManualTips(prev => prev.filter((_, i) => i !== index))
  }

  // Update tip field
  const updateTipField = (index: number, value: string) => {
    setManualTips(prev => prev.map((tip, i) => i === index ? value : tip))
  }

  // Reset consultation
  const resetConsultation = () => {
    setTranscript('')
    setManualSymptoms('')
    setManualDiagnosis('')
    setManualMedicines([{ medicine: '', dosage: '', frequency: '', duration: '', notes: '' }])
    setManualTips([''])
    setConversationId(null)
    
    // Clear the selected consultation in parent
    if (onClearConsultation) {
      onClearConsultation()
    }
  }

  return (
    <div className="space-y-6">
      {/* Viewing Existing Consultation Banner */}
      {existingConsultation && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-xl p-4 bg-blue-50 border-2 border-blue-200"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-blue-600" />
              <div>
                <h3 className="font-semibold text-blue-900">Viewing Saved Consultation</h3>
                <p className="text-sm text-blue-700">
                  Saved on {new Date(existingConsultation.created_at).toLocaleString()}
                </p>
              </div>
            </div>
            <button
              onClick={resetConsultation}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Consultation
            </button>
          </div>
        </motion.div>
      )}

      {/* Audio Recording Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-xl p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <Mic className="w-6 h-6 text-primary-600" />
          <h2 className="text-xl font-bold text-primary-900">Record Conversation</h2>
        </div>
        <p className="text-sm text-primary-600 mb-4">
          Record the patient conversation to automatically extract symptoms
        </p>
            <AudioRecorder onTranscriptionComplete={handleTranscriptionComplete} />
        
        {transcript && (
          <div className="mt-4">
            <label className="block text-sm font-semibold text-primary-900 mb-2">
              Recorded Transcript
                  </label>
                  <textarea
                    value={transcript}
              readOnly
              rows={4}
              className="input-primary bg-primary-50"
            />
            </div>
          )}
        </motion.div>

      {/* Manual Entry Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
        >
        {/* Symptoms */}
        <div className="glass-card rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Activity className="w-6 h-6 text-primary-600" />
            <h2 className="text-xl font-bold text-primary-900">Symptoms</h2>
          </div>
          <textarea
            value={manualSymptoms}
            onChange={(e) => setManualSymptoms(e.target.value)}
            rows={4}
            className="input-primary"
            placeholder="Enter patient symptoms (e.g., fever, headache, cough)..."
          />
          </div>

        {/* Diagnosis */}
        <div className="glass-card rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <FileText className="w-6 h-6 text-primary-600" />
            <h2 className="text-xl font-bold text-primary-900">Diagnosis</h2>
            {autoGenerating && (
              <Loader className="w-5 h-5 text-primary-600 animate-spin" />
            )}
                  </div>
          <textarea
            value={manualDiagnosis}
            onChange={(e) => setManualDiagnosis(e.target.value)}
            rows={4}
            className="input-primary"
            placeholder="Enter diagnosis or use AI Auto-Fill..."
          />
                </div>

        {/* Medications */}
        <div className="glass-card rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Pill className="w-6 h-6 text-primary-600" />
              <h2 className="text-xl font-bold text-primary-900">Medications</h2>
              {autoGenerating && (
                <Loader className="w-5 h-5 text-primary-600 animate-spin" />
              )}
            </div>
            <button
              onClick={addMedicineField}
              className="flex items-center gap-2 px-3 py-2 bg-primary-100 text-primary-700 rounded-lg hover:bg-primary-200 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Medicine
            </button>
          </div>
            <div className="space-y-4">
            {manualMedicines.map((med, index) => (
              <div key={index} className="card p-4 relative">
                {manualMedicines.length > 1 && (
                  <button
                    onClick={() => removeMedicineField(index)}
                    className="absolute top-2 right-2 p-1 text-red-600 hover:bg-red-100 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={med.medicine}
                    onChange={(e) => updateMedicineField(index, 'medicine', e.target.value)}
                    placeholder="Medicine name"
                    className="input-primary"
                  />
                  <input
                    type="text"
                    value={med.dosage}
                    onChange={(e) => updateMedicineField(index, 'dosage', e.target.value)}
                    placeholder="Dosage (e.g., 500mg)"
                    className="input-primary"
                  />
                  <input
                    type="text"
                    value={med.frequency}
                    onChange={(e) => updateMedicineField(index, 'frequency', e.target.value)}
                    placeholder="Frequency (e.g., Twice daily)"
                    className="input-primary"
                  />
                  <input
                    type="text"
                    value={med.duration}
                    onChange={(e) => updateMedicineField(index, 'duration', e.target.value)}
                    placeholder="Duration (e.g., 7 days)"
                    className="input-primary"
                  />
                  <input
                    type="text"
                    value={med.notes}
                    onChange={(e) => updateMedicineField(index, 'notes', e.target.value)}
                    placeholder="Notes (e.g., After meals)"
                    className="input-primary md:col-span-2"
                  />
                </div>
                </div>
              ))}
          </div>
        </div>

        {/* Health Tips */}
        <div className="glass-card rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Lightbulb className="w-6 h-6 text-primary-600" />
              <h2 className="text-xl font-bold text-primary-900">Health Tips</h2>
              {autoGenerating && (
                <Loader className="w-5 h-5 text-primary-600 animate-spin" />
              )}
            </div>
            <button
              onClick={addTipField}
              className="flex items-center gap-2 px-3 py-2 bg-primary-100 text-primary-700 rounded-lg hover:bg-primary-200 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Tip
            </button>
          </div>
          <div className="space-y-3">
            {manualTips.map((tip, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={tip}
                  onChange={(e) => updateTipField(index, e.target.value)}
                  placeholder="Enter health tip..."
                  className="input-primary flex-1"
                />
                {manualTips.length > 1 && (
              <button
                    onClick={() => removeTipField(index)}
                    className="px-3 py-2 text-red-600 hover:bg-red-100 rounded-lg"
              >
                    <X className="w-5 h-5" />
              </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Document Upload */}
        <DocumentUpload patientId={patient.id} conversationId={conversationId} />

        {/* Save Button */}
        <div className="flex gap-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
            onClick={saveManualEntry}
                disabled={loading}
            className="btn-primary flex items-center gap-2 flex-1"
              >
                {loading ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                Save Consultation
                  </>
                )}
              </motion.button>
          <button onClick={resetConsultation} className="btn-secondary">
            Clear All
            </button>
            <button onClick={() => window.print()} className="btn-secondary">
              <FileText className="w-5 h-5 inline mr-2" />
            Print
            </button>
          </div>
      </motion.div>
    </div>
  )
}

