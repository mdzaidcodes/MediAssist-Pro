"""
Medical image analysis service using LLaVA (vision model from Ollama)
"""
import httpx
import base64
import os
from pathlib import Path
from dotenv import load_dotenv
import logging

logger = logging.getLogger(__name__)

load_dotenv()

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
VISION_MODEL = os.getenv("VISION_MODEL", "llava:7b")  # LLaVA vision model

def encode_image_to_base64(image_path: str) -> str:
    """Encode image to base64 string"""
    with open(image_path, "rb") as image_file:
        return base64.b64encode(image_file.read()).decode('utf-8')

async def check_vision_model() -> dict:
    """Check if LLaVA vision model is available"""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            if response.status_code == 200:
                models = response.json().get("models", [])
                vision_model_available = any(
                    "llava" in model.get("name", "").lower() 
                    for model in models
                )
                return {
                    "available": vision_model_available,
                    "model": VISION_MODEL,
                    "status": "ready" if vision_model_available else "model_not_found"
                }
            return {"available": False, "status": "ollama_not_responding"}
    except Exception as e:
        logger.error(f"Error checking vision model: {e}")
        return {"available": False, "status": "error", "error": str(e)}

async def analyze_medical_image_with_llava(
    image_path: str,
    document_type: str,
    patient_info: dict = None
) -> dict:
    """
    Analyze medical image using LLaVA vision model
    
    Args:
        image_path: Path to the medical image
        document_type: Type of medical document (xray, mri, ct_scan, etc.)
        patient_info: Optional patient context
    
    Returns:
        dict with analysis results
    """
    try:
        # Check if vision model is available
        model_status = await check_vision_model()
        if not model_status["available"]:
            return {
                "summary": "Vision model (LLaVA) not available. Please install: ollama pull llava:7b",
                "findings": [],
                "abnormalities": [],
                "recommendations": ["Install LLaVA vision model to enable image analysis"],
                "error": "vision_model_unavailable"
            }
        
        # Encode image to base64
        image_base64 = encode_image_to_base64(image_path)
        
        # Prepare context
        patient_context = ""
        if patient_info:
            patient_context = f"\nPatient: Age {patient_info.get('age')}, Gender {patient_info.get('gender', 'N/A')}"
        
        # Create detailed medical prompt based on document type
        prompts = {
            "xray": f"""You are an expert radiologist. Analyze this X-ray image in detail.{patient_context}

Provide a structured analysis:
1. Image Quality: Comment on the technical quality
2. Anatomical Structures: Identify visible structures
3. Findings: List all observed findings (normal and abnormal)
4. Abnormalities: Highlight any concerning findings
5. Clinical Impression: Your professional assessment
6. Recommendations: Suggest next steps if needed

Be thorough but concise.""",
            
            "mri": f"""You are an expert radiologist. Analyze this MRI scan.{patient_context}

Provide:
1. Scan Quality and Sequences
2. Anatomical Assessment
3. Key Findings
4. Abnormalities or Lesions
5. Differential Diagnosis
6. Recommendations""",
            
            "ct_scan": f"""You are an expert radiologist. Analyze this CT scan.{patient_context}

Provide:
1. Image Quality
2. Anatomical Structures Visualized
3. Findings
4. Abnormalities
5. Clinical Significance
6. Recommendations""",
            
            "lab_report": f"""Analyze this laboratory report image.{patient_context}

Extract and analyze:
1. Test Types Visible
2. Values and Reference Ranges
3. Abnormal Results
4. Clinical Significance
5. Recommendations""",
            
            "general": f"""You are a medical imaging specialist. Analyze this medical image.{patient_context}

Provide:
1. Image Type Identification
2. Visible Structures
3. Findings
4. Abnormalities (if any)
5. Clinical Assessment
6. Recommendations"""
        }
        
        prompt = prompts.get(document_type, prompts["general"])
        
        logger.info(f"Analyzing {document_type} image with LLaVA...")
        
        # Call LLaVA API with image
        async with httpx.AsyncClient(timeout=120.0) as client:
            payload = {
                "model": VISION_MODEL,
                "prompt": prompt,
                "images": [image_base64],
                "stream": False
            }
            
            response = await client.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json=payload
            )
            
            if response.status_code == 200:
                result = response.json()
                analysis_text = result.get("response", "")
                
                # Parse the response into structured format
                return parse_vision_analysis(analysis_text)
            else:
                logger.error(f"LLaVA API error: {response.status_code}")
                return {
                    "summary": f"Error analyzing image: API returned {response.status_code}",
                    "findings": [],
                    "abnormalities": [],
                    "recommendations": []
                }
                
    except Exception as e:
        logger.error(f"Error in vision analysis: {e}")
        return {
            "summary": f"Error during image analysis: {str(e)}",
            "findings": [],
            "abnormalities": [],
            "recommendations": ["Please try again or check system logs"],
            "error": str(e)
        }

def parse_vision_analysis(analysis_text: str) -> dict:
    """
    Parse LLaVA's text response into structured format
    """
    # Split response into sections
    lines = [line.strip() for line in analysis_text.split('\n') if line.strip()]
    
    findings = []
    abnormalities = []
    recommendations = []
    summary_lines = []
    
    current_section = None
    
    for line in lines:
        line_lower = line.lower()
        
        # Detect sections
        if any(keyword in line_lower for keyword in ['finding', 'observation', 'visible']):
            current_section = 'findings'
        elif any(keyword in line_lower for keyword in ['abnormal', 'concern', 'lesion', 'pathology']):
            current_section = 'abnormalities'
        elif any(keyword in line_lower for keyword in ['recommend', 'suggest', 'follow', 'next step']):
            current_section = 'recommendations'
        elif any(keyword in line_lower for keyword in ['summary', 'impression', 'assessment']):
            current_section = 'summary'
        
        # Add content to appropriate section
        if current_section == 'findings' and not any(k in line_lower for k in ['finding:', 'findings:']):
            if line and not line.endswith(':'):
                findings.append(line)
        elif current_section == 'abnormalities' and not any(k in line_lower for k in ['abnormal:', 'abnormalities:']):
            if line and not line.endswith(':'):
                abnormalities.append(line)
        elif current_section == 'recommendations' and not any(k in line_lower for k in ['recommend:', 'recommendations:']):
            if line and not line.endswith(':'):
                recommendations.append(line)
        elif current_section == 'summary':
            if line and not line.endswith(':'):
                summary_lines.append(line)
    
    # Create summary from full text if no specific summary section
    summary = ' '.join(summary_lines) if summary_lines else analysis_text[:500]
    
    return {
        "summary": summary,
        "full_analysis": analysis_text,
        "findings": findings if findings else ["Analysis completed - see full analysis for details"],
        "abnormalities": abnormalities if abnormalities else ["No specific abnormalities highlighted"],
        "recommendations": recommendations if recommendations else ["Follow up with healthcare provider for detailed review"]
    }





