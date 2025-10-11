"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    age: int = Field(..., gt=0, lt=150)
    gender: Optional[str] = None
    height: Optional[float] = Field(None, gt=0, description="Height in cm")
    weight: Optional[float] = Field(None, gt=0, description="Weight in kg")
    blood_type: Optional[str] = None
    allergies: Optional[List[str]] = []
    chronic_conditions: Optional[List[str]] = []
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    blood_type: Optional[str] = None
    allergies: Optional[List[str]] = None
    chronic_conditions: Optional[List[str]] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None

class PatientResponse(PatientBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Conversation Schemas
class ConversationCreate(BaseModel):
    patient_id: int
    transcript: str

class ConversationUpdate(BaseModel):
    transcript: Optional[str] = None
    symptoms: Optional[List[str]] = None
    followup_answers: Optional[Dict[str, str]] = None
    final_diagnosis: Optional[str] = None
    prescribed_medicines: Optional[List[Dict[str, Any]]] = None
    tips: Optional[List[str]] = None
    doctor_notes: Optional[str] = None
    status: Optional[str] = None

class ConversationResponse(BaseModel):
    id: int
    patient_id: int
    transcript: Optional[str]
    symptoms: Optional[List[str]]
    potential_diagnoses: Optional[List[Dict[str, Any]]]
    followup_questions: Optional[List[Dict[str, Any]]]
    followup_answers: Optional[Dict[str, str]]
    final_diagnosis: Optional[str]
    prescribed_medicines: Optional[List[Dict[str, Any]]]
    doctor_notes: Optional[str]
    tips: Optional[List[str]]
    status: str
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Diagnosis Schemas
class DiagnosisRequest(BaseModel):
    conversation_id: int
    symptoms: List[str]
    patient_info: Optional[Dict[str, Any]] = None

class FollowupAnswersRequest(BaseModel):
    conversation_id: int
    answers: Dict[str, str]

class FinalizeRequest(BaseModel):
    conversation_id: int
    selected_diagnosis: str

# Document Schemas
class DocumentResponse(BaseModel):
    id: int
    patient_id: int
    conversation_id: Optional[int]
    filename: str
    file_path: str
    file_type: Optional[str]
    mime_type: Optional[str]
    ai_analysis: Optional[str]
    ai_findings: Optional[Dict[str, Any]]
    uploaded_at: datetime
    
    class Config:
        from_attributes = True

class DocumentAnalysisRequest(BaseModel):
    document_id: int
    analysis_type: Optional[str] = "general"  # general, lab_report, xray, etc.


