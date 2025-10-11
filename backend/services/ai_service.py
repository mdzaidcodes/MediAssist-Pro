"""
AI Service using Ollama for medical diagnosis and analysis
"""
import httpx
import json
import os
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

load_dotenv()

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3:8b")

async def check_ollama_connection() -> Dict[str, Any]:
    """Check if Ollama is running and accessible"""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            if response.status_code == 200:
                return {"status": "connected", "available": True}
            return {"status": "error", "available": False}
    except Exception as e:
        return {"status": "error", "available": False, "error": str(e)}

async def generate_completion(prompt: str, system_prompt: str = "") -> str:
    """Generate completion from Ollama"""
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            payload = {
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "system": system_prompt
            }
            
            response = await client.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json=payload
            )
            
            if response.status_code == 200:
                result = response.json()
                return result.get("response", "")
            else:
                return f"Error: Unable to generate response (Status: {response.status_code})"
    except Exception as e:
        return f"Error: {str(e)}"

async def extract_symptoms(transcript: str) -> List[str]:
    """Extract symptoms from conversation transcript"""
    system_prompt = """You are a medical assistant AI. Your task is to extract symptoms from doctor-patient conversations.
    Return ONLY a JSON array of symptoms, nothing else. Be specific and medical."""
    
    prompt = f"""Extract all symptoms mentioned in this medical conversation. Return only a JSON array of symptoms.

Conversation:
{transcript}

Return format: ["symptom1", "symptom2", "symptom3"]
"""
    
    response = await generate_completion(prompt, system_prompt)
    
    try:
        # Try to extract JSON array from response
        start = response.find('[')
        end = response.rfind(']') + 1
        if start >= 0 and end > start:
            symptoms_json = response[start:end]
            symptoms = json.loads(symptoms_json)
            return symptoms
        return []
    except Exception as e:
        print(f"Error parsing symptoms: {e}")
        return []

async def generate_potential_diagnoses(
    symptoms: List[str],
    patient_age: int,
    patient_gender: Optional[str] = None,
    chronic_conditions: Optional[List[str]] = None
) -> List[Dict[str, Any]]:
    """Generate potential diagnoses based on symptoms and patient info"""
    system_prompt = """You are an expert medical diagnostic AI. Provide potential diagnoses based on symptoms.
    Return ONLY a JSON array of diagnoses with probability, nothing else."""
    
    patient_info = f"Age: {patient_age}"
    if patient_gender:
        patient_info += f", Gender: {patient_gender}"
    if chronic_conditions:
        patient_info += f", Chronic Conditions: {', '.join(chronic_conditions)}"
    
    prompt = f"""Based on the following symptoms and patient information, provide 3-5 most likely diagnoses.

Patient Info: {patient_info}
Symptoms: {', '.join(symptoms)}

Return as JSON array with this exact format:
[
  {{"diagnosis": "Condition Name", "probability": "high/medium/low", "description": "Brief description"}},
  ...
]
"""
    
    response = await generate_completion(prompt, system_prompt)
    
    try:
        start = response.find('[')
        end = response.rfind(']') + 1
        if start >= 0 and end > start:
            diagnoses_json = response[start:end]
            diagnoses = json.loads(diagnoses_json)
            return diagnoses
        return []
    except Exception as e:
        print(f"Error parsing diagnoses: {e}")
        return []

async def generate_followup_questions(
    symptoms: List[str],
    potential_diagnoses: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """Generate followup questions to narrow down diagnosis"""
    system_prompt = """You are a medical diagnostic AI. Generate specific questions to differentiate between potential diagnoses.
    Return ONLY a JSON array of questions."""
    
    diagnoses_text = ", ".join([d.get("diagnosis", "") for d in potential_diagnoses])
    
    prompt = f"""Generate 4-6 specific medical questions to help differentiate between these potential diagnoses:

Symptoms: {', '.join(symptoms)}
Potential Diagnoses: {diagnoses_text}

Return as JSON array with this format:
[
  {{"question": "Question text?", "purpose": "What this helps diagnose"}},
  ...
]
"""
    
    response = await generate_completion(prompt, system_prompt)
    
    try:
        start = response.find('[')
        end = response.rfind(']') + 1
        if start >= 0 and end > start:
            questions_json = response[start:end]
            questions = json.loads(questions_json)
            return questions
        return []
    except Exception as e:
        print(f"Error parsing questions: {e}")
        return []

async def finalize_diagnosis(
    symptoms: List[str],
    potential_diagnoses: List[Dict[str, Any]],
    followup_answers: Dict[str, str],
    patient_info: Dict[str, Any]
) -> str:
    """Finalize diagnosis based on all available information"""
    system_prompt = """You are an expert medical diagnostic AI. Based on all information, provide a final diagnosis.
    Be specific and consider all factors."""
    
    prompt = f"""Based on all the following information, provide a final diagnosis:

Patient Info: Age {patient_info.get('age')}, Gender {patient_info.get('gender', 'N/A')}
Symptoms: {', '.join(symptoms)}
Potential Diagnoses: {json.dumps(potential_diagnoses, indent=2)}
Follow-up Q&A: {json.dumps(followup_answers, indent=2)}

Provide the most likely final diagnosis with a brief explanation.
"""
    
    response = await generate_completion(prompt, system_prompt)
    return response.strip()

async def generate_medicines(
    diagnosis: str,
    patient_age: int,
    patient_weight: Optional[float],
    allergies: Optional[List[str]] = None
) -> List[Dict[str, Any]]:
    """Generate medicine recommendations with dosages"""
    system_prompt = """You are a medical prescription AI. Provide medicine recommendations with proper dosages.
    Return ONLY a JSON array. Consider patient factors and allergies."""
    
    patient_info = f"Age: {patient_age}"
    if patient_weight:
        patient_info += f", Weight: {patient_weight}kg"
    if allergies:
        patient_info += f", Allergies: {', '.join(allergies)}"
    
    prompt = f"""Recommend appropriate medications for this diagnosis, considering patient factors:

Diagnosis: {diagnosis}
Patient Info: {patient_info}

Return as JSON array with this format:
[
  {{"medicine": "Name", "dosage": "Amount", "frequency": "Times per day", "duration": "Days", "notes": "Special instructions"}},
  ...
]
"""
    
    response = await generate_completion(prompt, system_prompt)
    
    try:
        start = response.find('[')
        end = response.rfind(']') + 1
        if start >= 0 and end > start:
            medicines_json = response[start:end]
            medicines = json.loads(medicines_json)
            return medicines
        return []
    except Exception as e:
        print(f"Error parsing medicines: {e}")
        return []

async def generate_health_tips(diagnosis: str, symptoms: List[str]) -> List[str]:
    """Generate health tips for patient"""
    system_prompt = """You are a medical advisory AI. Provide practical health tips for patients.
    Return ONLY a JSON array of tips."""
    
    prompt = f"""Provide 4-6 practical health tips for a patient with:

Diagnosis: {diagnosis}
Symptoms: {', '.join(symptoms)}

Return as JSON array: ["tip1", "tip2", ...]
"""
    
    response = await generate_completion(prompt, system_prompt)
    
    try:
        start = response.find('[')
        end = response.rfind(']') + 1
        if start >= 0 and end > start:
            tips_json = response[start:end]
            tips = json.loads(tips_json)
            return tips
        return []
    except Exception as e:
        print(f"Error parsing tips: {e}")
        return []

async def analyze_medical_document(
    file_content: str,
    document_type: str,
    patient_info: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """Analyze medical documents (text-based: lab reports, PDFs, etc.)"""
    system_prompt = """You are a medical document analysis AI. Analyze the document and provide structured findings."""
    
    patient_context = ""
    if patient_info:
        patient_context = f"\nPatient Context: Age {patient_info.get('age')}, Gender {patient_info.get('gender', 'N/A')}"
    
    prompt = f"""Analyze this medical document:

Document Type: {document_type}
{patient_context}

Document Content:
{file_content[:2000]}  # Limit content length

Provide:
1. Summary of findings
2. Key abnormalities (if any)
3. Recommendations

Return as JSON with format:
{{
  "summary": "Brief summary",
  "findings": ["finding1", "finding2"],
  "abnormalities": ["abnormality1", ...],
  "recommendations": ["recommendation1", ...]
}}
"""
    
    response = await generate_completion(prompt, system_prompt)
    
    try:
        start = response.find('{')
        end = response.rfind('}') + 1
        if start >= 0 and end > start:
            analysis_json = response[start:end]
            analysis = json.loads(analysis_json)
            return analysis
        return {"summary": response, "findings": [], "abnormalities": [], "recommendations": []}
    except Exception as e:
        print(f"Error parsing analysis: {e}")
        return {"summary": response, "findings": [], "abnormalities": [], "recommendations": []}

