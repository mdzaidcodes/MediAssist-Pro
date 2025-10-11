"""
MediAssist-Pro Backend API
FastAPI application for medical assistant with AI-powered diagnosis
"""
from fastapi import FastAPI, File, UploadFile, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
import os
from pathlib import Path

from database import engine, Base, get_db, init_db
from routers import patients, conversations, diagnosis, documents, transcription, auth, patient_voice
from models import Patient, Conversation, MedicalDocument
from models_auth import User
from services.db_init_service import create_database_if_not_exists, test_database_connection
import logging

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Automatically create database if it doesn't exist
logger.info("=" * 60)
logger.info("MediAssist Pro - Starting Database Initialization")
logger.info("=" * 60)

if create_database_if_not_exists():
    logger.info("Database check/creation completed successfully")
    
    # Test connection to the target database
    if test_database_connection():
        # Create database tables
        init_db()
    else:
        logger.error("Failed to connect to database. Please check your configuration.")
else:
    logger.warning("Database initialization failed. Proceeding with caution...")
    # Still try to initialize tables in case database exists
    try:
        init_db()
    except Exception as e:
        logger.error(f"Failed to initialize database tables: {e}")

logger.info("=" * 60)

# Create upload directory
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI(
    title="MediAssist-Pro API",
    description="AI-powered medical assistant for doctors",
    version="1.0.0"
)

# CORS middleware for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",  # Alternative port
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=3600,
)

# Mount static files for uploads
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["authentication"])
app.include_router(patients.router, prefix="/api/patients", tags=["patients"])
app.include_router(patient_voice.router, prefix="/api/patient-voice", tags=["patient-voice"])
app.include_router(conversations.router, prefix="/api/conversations", tags=["conversations"])
app.include_router(diagnosis.router, prefix="/api/diagnosis", tags=["diagnosis"])
app.include_router(documents.router, prefix="/api/documents", tags=["documents"])
app.include_router(transcription.router, prefix="/api/transcription", tags=["transcription"])

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "message": "MediAssist-Pro API is running",
        "version": "1.0.0"
    }

@app.get("/api/health")
async def health_check():
    """Detailed health check including Ollama and AI services"""
    from services.ai_service import check_ollama_connection
    from services.vision_service import check_vision_model
    
    ollama_status = await check_ollama_connection()
    vision_status = await check_vision_model()
    
    # Check Whisper
    whisper_available = False
    try:
        from services.transcription_service import get_whisper_model
        get_whisper_model()
        whisper_available = True
    except:
        pass
    
    return {
        "api": "healthy",
        "database": "connected",
        "ollama": ollama_status,
        "vision_model": vision_status,
        "whisper": {"available": whisper_available, "model": "small.en"}
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

