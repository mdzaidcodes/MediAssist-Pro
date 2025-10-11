"""
Medical document management and analysis endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional
import os
import shutil
from pathlib import Path
from datetime import datetime
from database import get_db
from models import MedicalDocument, Patient
from schemas import DocumentResponse, DocumentAnalysisRequest
from services.ai_service import analyze_medical_document
from services.vision_service import analyze_medical_image_with_llava, check_vision_model
import PyPDF2
from PIL import Image
import io

router = APIRouter()

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

def read_pdf_content(file_path: str) -> str:
    """Extract text content from PDF"""
    try:
        with open(file_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            text = ""
            for page in pdf_reader.pages:
                text += page.extract_text()
            return text
    except Exception as e:
        return f"Error reading PDF: {str(e)}"

def analyze_image(file_path: str) -> str:
    """Basic image analysis (size, format)"""
    try:
        with Image.open(file_path) as img:
            return f"Image: {img.format}, Size: {img.size}, Mode: {img.mode}"
    except Exception as e:
        return f"Error analyzing image: {str(e)}"

@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    patient_id: int = Form(...),
    conversation_id: Optional[int] = Form(None),
    file_type: Optional[str] = Form("general"),
    db: Session = Depends(get_db)
):
    """Upload medical document or image"""
    # Verify patient exists
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Create patient-specific directory
    patient_dir = UPLOAD_DIR / f"patient_{patient_id}"
    patient_dir.mkdir(exist_ok=True)
    
    # Generate unique filename
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    file_extension = Path(file.filename).suffix
    unique_filename = f"{timestamp}_{file.filename}"
    file_path = patient_dir / unique_filename
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Create database record
    db_document = MedicalDocument(
        patient_id=patient_id,
        conversation_id=conversation_id,
        filename=file.filename,
        file_path=str(file_path),
        file_type=file_type,
        mime_type=file.content_type
    )
    
    db.add(db_document)
    db.commit()
    db.refresh(db_document)
    
    return db_document

@router.post("/analyze/{document_id}")
async def analyze_document(
    document_id: int,
    db: Session = Depends(get_db)
):
    """Analyze a medical document using AI (LLaVA for images, LLM for text)"""
    document = db.query(MedicalDocument).filter(
        MedicalDocument.id == document_id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    patient = document.patient
    file_path = document.file_path
    
    # Check if it's an image that should use vision AI
    is_medical_image = (
        document.mime_type and document.mime_type.startswith("image/") and
        document.file_type in ["xray", "mri", "ct_scan", "general"]
    )
    
    if is_medical_image:
        # Use LLaVA vision model for actual image analysis
        analysis = await analyze_medical_image_with_llava(
            image_path=file_path,
            document_type=document.file_type,
            patient_info={
                "age": patient.age,
                "gender": patient.gender
            }
        )
    else:
        # Extract text content for text-based analysis
        content = ""
        
        if document.mime_type == "application/pdf":
            content = read_pdf_content(file_path)
        elif document.mime_type and document.mime_type.startswith("image/"):
            # For non-medical images, use basic analysis
            content = analyze_image(file_path)
        else:
            # Try to read as text
            try:
                with open(file_path, 'r') as f:
                    content = f.read()
            except:
                content = "Unable to extract text content from file."
        
        # Analyze text content with LLM
        analysis = await analyze_medical_document(
            file_content=content,
            document_type=document.file_type,
            patient_info={
                "age": patient.age,
                "gender": patient.gender
            }
        )
    
    # Update document with analysis
    document.ai_analysis = analysis.get("summary", "")
    document.ai_findings = analysis
    
    db.commit()
    db.refresh(document)
    
    return {
        "document_id": document_id,
        "analysis": analysis,
        "analysis_type": "vision" if is_medical_image else "text"
    }

@router.get("/vision-status")
async def get_vision_status():
    """Check if vision model (LLaVA) is available"""
    status = await check_vision_model()
    return status

@router.get("/patient/{patient_id}", response_model=list[DocumentResponse])
async def get_patient_documents(
    patient_id: int,
    db: Session = Depends(get_db)
):
    """Get all documents for a patient"""
    documents = db.query(MedicalDocument).filter(
        MedicalDocument.patient_id == patient_id
    ).order_by(MedicalDocument.uploaded_at.desc()).all()
    
    return documents

@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: int, db: Session = Depends(get_db)):
    """Get a specific document by ID"""
    document = db.query(MedicalDocument).filter(
        MedicalDocument.id == document_id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    return document

@router.delete("/{document_id}", status_code=204)
async def delete_document(document_id: int, db: Session = Depends(get_db)):
    """Delete a document"""
    document = db.query(MedicalDocument).filter(
        MedicalDocument.id == document_id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Delete file from filesystem
    try:
        os.remove(document.file_path)
    except Exception as e:
        print(f"Error deleting file: {e}")
    
    # Delete from database
    db.delete(document)
    db.commit()
    
    return None

