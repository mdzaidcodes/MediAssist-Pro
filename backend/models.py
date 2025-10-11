"""
SQLAlchemy database models
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey, JSON, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class Patient(Base):
    """Patient information model"""
    __tablename__ = "patients"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String(20))
    height = Column(Float)  # in cm
    weight = Column(Float)  # in kg
    blood_type = Column(String(5))
    allergies = Column(JSON)  # List of allergies
    chronic_conditions = Column(JSON)  # List of chronic conditions
    phone = Column(String(20))
    email = Column(String(100))
    address = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    conversations = relationship("Conversation", back_populates="patient", cascade="all, delete-orphan")
    documents = relationship("MedicalDocument", back_populates="patient", cascade="all, delete-orphan")

class Conversation(Base):
    """Conversation and diagnosis session model"""
    __tablename__ = "conversations"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    transcript = Column(Text)  # Raw conversation transcript
    symptoms = Column(JSON)  # Extracted symptoms list
    potential_diagnoses = Column(JSON)  # AI-generated potential diagnoses
    followup_questions = Column(JSON)  # Questions asked to narrow diagnosis
    followup_answers = Column(JSON)  # Answers to followup questions
    final_diagnosis = Column(Text)  # Final confirmed diagnosis
    prescribed_medicines = Column(JSON)  # List of medicines with dosages
    doctor_notes = Column(Text)  # Additional notes from doctor
    tips = Column(JSON)  # Health tips for patient
    status = Column(String(50), default="in_progress")  # in_progress, completed, archived
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    patient = relationship("Patient", back_populates="conversations")

class MedicalDocument(Base):
    """Medical documents and images model"""
    __tablename__ = "medical_documents"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=True)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_type = Column(String(50))  # lab_report, xray, mri, ct_scan, prescription, etc.
    mime_type = Column(String(100))
    ai_analysis = Column(Text)  # AI-generated analysis of the document
    ai_findings = Column(JSON)  # Structured findings from AI
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    patient = relationship("Patient", back_populates="documents")


