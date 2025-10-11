"""
Diagnosis workflow endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Conversation, Patient
from schemas import DiagnosisRequest, FollowupAnswersRequest, FinalizeRequest
from services.ai_service import (
    generate_potential_diagnoses,
    generate_followup_questions,
    finalize_diagnosis,
    generate_medicines,
    generate_health_tips
)

router = APIRouter()

@router.post("/generate-diagnoses")
async def generate_diagnoses(
    request: DiagnosisRequest,
    db: Session = Depends(get_db)
):
    """Generate potential diagnoses based on symptoms"""
    conversation = db.query(Conversation).filter(
        Conversation.id == request.conversation_id
    ).first()
    
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    patient = conversation.patient
    
    # Generate potential diagnoses
    potential_diagnoses = await generate_potential_diagnoses(
        symptoms=request.symptoms,
        patient_age=patient.age,
        patient_gender=patient.gender,
        chronic_conditions=patient.chronic_conditions
    )
    
    # Generate followup questions
    followup_questions = await generate_followup_questions(
        symptoms=request.symptoms,
        potential_diagnoses=potential_diagnoses
    )
    
    # Update conversation
    conversation.symptoms = request.symptoms
    conversation.potential_diagnoses = potential_diagnoses
    conversation.followup_questions = followup_questions
    
    db.commit()
    db.refresh(conversation)
    
    return {
        "potential_diagnoses": potential_diagnoses,
        "followup_questions": followup_questions
    }

@router.post("/submit-followup-answers")
async def submit_followup_answers(
    request: FollowupAnswersRequest,
    db: Session = Depends(get_db)
):
    """Submit answers to followup questions"""
    conversation = db.query(Conversation).filter(
        Conversation.id == request.conversation_id
    ).first()
    
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Update conversation with answers
    conversation.followup_answers = request.answers
    
    db.commit()
    db.refresh(conversation)
    
    return {
        "message": "Followup answers submitted successfully",
        "conversation_id": conversation.id
    }

@router.post("/auto-generate-from-symptoms")
async def auto_generate_from_symptoms(
    request: DiagnosisRequest,
    db: Session = Depends(get_db)
):
    """Auto-generate diagnosis, medications, and tips from symptoms"""
    conversation = db.query(Conversation).filter(
        Conversation.id == request.conversation_id
    ).first()
    
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    patient = conversation.patient
    
    # Generate potential diagnoses
    potential_diagnoses = await generate_potential_diagnoses(
        symptoms=request.symptoms,
        patient_age=patient.age,
        patient_gender=patient.gender,
        chronic_conditions=patient.chronic_conditions
    )
    
    # Get the most likely diagnosis (first one with highest probability)
    diagnosis_text = ""
    if potential_diagnoses and len(potential_diagnoses) > 0:
        top_diagnosis = potential_diagnoses[0]
        diagnosis_text = f"{top_diagnosis.get('diagnosis', '')} - {top_diagnosis.get('description', '')}"
    
    # Generate medicines based on diagnosis
    medicines = await generate_medicines(
        diagnosis=diagnosis_text,
        patient_age=patient.age,
        patient_weight=patient.weight,
        allergies=patient.allergies
    )
    
    # Generate health tips
    tips = await generate_health_tips(
        diagnosis=diagnosis_text,
        symptoms=request.symptoms
    )
    
    return {
        "diagnosis": diagnosis_text,
        "potential_diagnoses": potential_diagnoses,
        "medicines": medicines,
        "tips": tips
    }

@router.post("/finalize")
async def finalize_diagnosis_endpoint(
    request: FinalizeRequest,
    db: Session = Depends(get_db)
):
    """Finalize diagnosis and generate treatment plan"""
    conversation = db.query(Conversation).filter(
        Conversation.id == request.conversation_id
    ).first()
    
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    patient = conversation.patient
    
    # Finalize diagnosis
    final_diagnosis_text = await finalize_diagnosis(
        symptoms=conversation.symptoms or [],
        potential_diagnoses=conversation.potential_diagnoses or [],
        followup_answers=conversation.followup_answers or {},
        patient_info={
            "age": patient.age,
            "gender": patient.gender,
            "weight": patient.weight,
            "height": patient.height
        }
    )
    
    # Generate medicines
    medicines = await generate_medicines(
        diagnosis=final_diagnosis_text,
        patient_age=patient.age,
        patient_weight=patient.weight,
        allergies=patient.allergies
    )
    
    # Generate health tips
    tips = await generate_health_tips(
        diagnosis=final_diagnosis_text,
        symptoms=conversation.symptoms or []
    )
    
    # Update conversation
    conversation.final_diagnosis = final_diagnosis_text
    conversation.prescribed_medicines = medicines
    conversation.tips = tips
    conversation.status = "completed"
    
    db.commit()
    db.refresh(conversation)
    
    return {
        "final_diagnosis": final_diagnosis_text,
        "medicines": medicines,
        "tips": tips,
        "conversation": conversation
    }


