"""
Voice-based patient registration endpoints
"""
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional
import os
from pathlib import Path
from services.transcription_service import transcribe_audio_file
from services.patient_extraction_service import extract_patient_info_from_text, refine_patient_info
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

# Temporary directory for audio files
TEMP_AUDIO_DIR = Path("temp_audio")
TEMP_AUDIO_DIR.mkdir(exist_ok=True)

@router.post("/extract-patient-info")
async def extract_patient_info_from_audio(
    audio_file: UploadFile = File(...)
):
    """
    Extract patient information from voice recording
    1. Transcribe audio using Whisper
    2. Extract structured patient data using LLM
    """
    # Save uploaded file temporarily
    temp_file_path = TEMP_AUDIO_DIR / f"patient_reg_{audio_file.filename}"
    
    try:
        # Save audio file
        with open(temp_file_path, "wb") as buffer:
            content = await audio_file.read()
            buffer.write(content)
        
        logger.info(f"Processing audio file: {audio_file.filename}")
        
        # Transcribe audio
        transcript = await transcribe_audio_file(temp_file_path)
        logger.info(f"Transcription: {transcript[:100]}...")
        
        # Extract patient information
        patient_data = await extract_patient_info_from_text(transcript)
        
        return {
            "success": True,
            "transcript": transcript,
            "patient_data": patient_data
        }
        
    except Exception as e:
        logger.error(f"Error extracting patient info: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to extract patient information: {str(e)}"
        )
    
    finally:
        # Clean up temporary file
        if temp_file_path.exists():
            try:
                os.remove(temp_file_path)
            except Exception as e:
                logger.warning(f"Failed to delete temp file: {e}")

@router.post("/extract-from-text")
async def extract_patient_info_from_text_endpoint(
    transcription: str = Form(...)
):
    """
    Extract patient information from text transcription
    Useful for manual text input or when audio is already transcribed
    """
    try:
        patient_data = await extract_patient_info_from_text(transcription)
        
        return {
            "success": True,
            "patient_data": patient_data
        }
        
    except Exception as e:
        logger.error(f"Error extracting from text: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to extract patient information: {str(e)}"
        )

@router.post("/refine-patient-info")
async def refine_patient_info_endpoint(
    existing_data: dict,
    additional_speech: str = Form(...)
):
    """
    Refine existing patient data with additional speech input
    """
    try:
        updated_data = await refine_patient_info(existing_data, additional_speech)
        
        return {
            "success": True,
            "patient_data": updated_data
        }
        
    except Exception as e:
        logger.error(f"Error refining patient info: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to refine patient information: {str(e)}"
        )





