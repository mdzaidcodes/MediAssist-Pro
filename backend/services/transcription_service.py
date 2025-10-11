"""
Speech-to-text transcription service using OpenAI Whisper
"""
import whisper
import os
import torch
from pathlib import Path
import logging

logger = logging.getLogger(__name__)

# Load Whisper model (small.en for English-only, faster performance)
# This loads once when the service starts
WHISPER_MODEL = None

def get_whisper_model():
    """Get or initialize Whisper model"""
    global WHISPER_MODEL
    if WHISPER_MODEL is None:
        try:
            # Use small.en for faster English transcription
            # Options: tiny.en, base.en, small.en, medium.en, large
            logger.info("Loading Whisper model (small.en)...")
            device = "cuda" if torch.cuda.is_available() else "cpu"
            WHISPER_MODEL = whisper.load_model("small.en", device=device)
            logger.info(f"Whisper model loaded successfully on {device}")
        except Exception as e:
            logger.error(f"Error loading Whisper model: {e}")
            raise
    return WHISPER_MODEL

async def transcribe_audio(audio_file_path: str) -> dict:
    """
    Transcribe audio file to text using Whisper
    
    Args:
        audio_file_path: Path to audio file (supports mp3, wav, m4a, webm, etc.)
    
    Returns:
        dict with 'text' and 'language' keys
    """
    try:
        model = get_whisper_model()
        
        # Transcribe with Whisper
        logger.info(f"Transcribing audio file: {audio_file_path}")
        result = model.transcribe(
            audio_file_path,
            language="en",  # Force English for faster processing
            task="transcribe",
            verbose=False
        )
        
        logger.info("Transcription completed successfully")
        
        return {
            "text": result["text"].strip(),
            "language": result.get("language", "en"),
            "segments": result.get("segments", [])
        }
        
    except Exception as e:
        logger.error(f"Error transcribing audio: {e}")
        raise Exception(f"Transcription failed: {str(e)}")

async def transcribe_audio_file(file_path: Path) -> str:
    """
    Simplified transcription function that returns just the text
    """
    result = await transcribe_audio(str(file_path))
    return result["text"]





