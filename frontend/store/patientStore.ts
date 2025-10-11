import { create } from 'zustand'
import axios from 'axios'
import { showSuccess, showError } from '@/utils/swal'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export interface Patient {
  id: number
  first_name: string
  last_name: string
  age: number
  gender?: string
  height?: number
  weight?: number
  blood_type?: string
  allergies?: string[]
  chronic_conditions?: string[]
  phone?: string
  email?: string
  address?: string
  created_at: string
  updated_at: string
}

export interface Conversation {
  id: number
  patient_id: number
  transcript?: string
  symptoms?: string[]
  potential_diagnoses?: any[]
  followup_questions?: any[]
  followup_answers?: Record<string, string>
  final_diagnosis?: string
  prescribed_medicines?: any[]
  doctor_notes?: string
  tips?: string[]
  status: string
  created_at: string
  updated_at: string
}

interface PatientStore {
  patients: Patient[]
  currentPatient: Patient | null
  currentConversation: Conversation | null
  loading: boolean
  
  // Patient actions
  fetchPatients: () => Promise<void>
  fetchPatient: (id: number) => Promise<void>
  createPatient: (data: Partial<Patient>) => Promise<Patient | null>
  updatePatient: (id: number, data: Partial<Patient>) => Promise<void>
  deletePatient: (id: number) => Promise<void>
  setCurrentPatient: (patient: Patient | null) => void
  
  // Conversation actions
  createConversation: (patientId: number, transcript: string) => Promise<Conversation | null>
  fetchConversation: (id: number) => Promise<void>
  setCurrentConversation: (conversation: Conversation | null) => void
}

export const usePatientStore = create<PatientStore>((set, get) => ({
  patients: [],
  currentPatient: null,
  currentConversation: null,
  loading: false,

  fetchPatients: async () => {
    set({ loading: true })
    try {
      const response = await axios.get(`${API_BASE_URL}/api/patients/`)
      set({ patients: response.data, loading: false })
    } catch (error) {
      console.error('Error fetching patients:', error)
      showError('Failed to load patients')
      set({ loading: false })
    }
  },

  fetchPatient: async (id: number) => {
    set({ loading: true })
    try {
      const response = await axios.get(`${API_BASE_URL}/api/patients/${id}`)
      set({ currentPatient: response.data, loading: false })
    } catch (error) {
      console.error('Error fetching patient:', error)
      showError('Failed to load patient')
      set({ loading: false })
    }
  },

  createPatient: async (data: Partial<Patient>) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/patients/`, data)
      const newPatient = response.data
      set(state => ({ patients: [newPatient, ...state.patients] }))
      showSuccess('Patient created successfully!')
      return newPatient
    } catch (error) {
      console.error('Error creating patient:', error)
      showError('Failed to create patient')
      return null
    }
  },

  updatePatient: async (id: number, data: Partial<Patient>) => {
    try {
      const response = await axios.put(`${API_BASE_URL}/api/patients/${id}`, data)
      const updatedPatient = response.data
      set(state => ({
        patients: state.patients.map(p => p.id === id ? updatedPatient : p),
        currentPatient: state.currentPatient?.id === id ? updatedPatient : state.currentPatient
      }))
      showSuccess('Patient updated successfully!')
    } catch (error) {
      console.error('Error updating patient:', error)
      showError('Failed to update patient')
    }
  },

  deletePatient: async (id: number) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/patients/${id}`)
      set(state => ({
        patients: state.patients.filter(p => p.id !== id),
        currentPatient: state.currentPatient?.id === id ? null : state.currentPatient
      }))
      showSuccess('Patient deleted successfully!')
    } catch (error) {
      console.error('Error deleting patient:', error)
      showError('Failed to delete patient')
    }
  },

  setCurrentPatient: (patient: Patient | null) => {
    set({ currentPatient: patient })
  },

  createConversation: async (patientId: number, transcript: string) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/conversations/`, {
        patient_id: patientId,
        transcript
      })
      const conversation = response.data
      set({ currentConversation: conversation })
      showSuccess('Conversation created!')
      return conversation
    } catch (error) {
      console.error('Error creating conversation:', error)
      showError('Failed to create conversation')
      return null
    }
  },

  fetchConversation: async (id: number) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/conversations/${id}`)
      set({ currentConversation: response.data })
    } catch (error) {
      console.error('Error fetching conversation:', error)
      showError('Failed to load conversation')
    }
  },

  setCurrentConversation: (conversation: Conversation | null) => {
    set({ currentConversation: conversation })
  }
}))

