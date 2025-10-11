"""
Audio transcription endpoints using Whisper
"""
from fastapi import APIRouter, UploadFile, File, HTTPException
from pathlib import Path
import shutil
import os
from services.transcription_service import transcribe_audio_file
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

# Temporary directory for audio files
TEMP_AUDIO_DIR = Path("temp_audio")
TEMP_AUDIO_DIR.mkdir(exist_ok=True)

@router.post("/transcribe")
async def transcribe_audio_endpoint(
    audio_file: UploadFile = File(...)
):
    """
    Transcribe audio file to text using Whisper
    
    Accepts: mp3, wav, m4a, webm, ogg, etc.
    """
    # Validate file type
    allowed_extensions = {'.mp3', '.wav', '.m4a', '.webm', '.ogg', '.flac', '.aac'}
    file_ext = Path(audio_file.filename).suffix.lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format. Allowed: {', '.join(allowed_extensions)}"
        )
    
    # Save uploaded file temporarily
    temp_file_path = TEMP_AUDIO_DIR / f"temp_{audio_file.filename}"
    
    try:
        # Save file
        with open(temp_file_path, "wb") as buffer:
            shutil.copyfileobj(audio_file.file, buffer)
        
        logger.info(f"Processing audio file: {audio_file.filename}")
        
        # Transcribe
        transcript = await transcribe_audio_file(temp_file_path)
        
        logger.info(f"Transcription successful: {len(transcript)} characters")
        
        return {
            "success": True,
            "transcript": transcript,
            "filename": audio_file.filename,
            "char_count": len(transcript)
        }
        
    except Exception as e:
        logger.error(f"Transcription error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Transcription failed: {str(e)}"
        )
    
    finally:
        # Clean up temporary file
        if temp_file_path.exists():
            try:
                os.remove(temp_file_path)
            except Exception as e:
                logger.warning(f"Failed to delete temp file: {e}")

@router.get("/whisper-status")
async def whisper_status():
    """Check if Whisper is loaded and ready"""
    try:
        from services.transcription_service import get_whisper_model
        model = get_whisper_model()
        return {
            "status": "ready",
            "model": "small.en",
            "available": True
        }
    except Exception as e:
        return {
            "status": "error",
            "available": False,
            "error": str(e)
        }





