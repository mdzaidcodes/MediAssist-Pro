"""
Service to extract patient information from transcribed speech using LLM
"""
import json
import re
from typing import Dict, Any, Optional
from services.ai_service import generate_completion

async def extract_patient_info_from_text(transcription: str) -> Dict[str, Any]:
    """
    Extract structured patient information from natural language transcription
    
    Args:
        transcription: Raw text from doctor's speech about patient
    
    Returns:
        Dictionary with extracted patient fields
    """
    system_prompt = """You are a medical data extraction AI. Extract patient information from doctor's speech.
    Return ONLY valid JSON with the exact structure specified. Use null for missing fields."""
    
    prompt = f"""Extract patient registration information from this doctor's speech:

"{transcription}"

Return ONLY a JSON object with these exact fields (use null if not mentioned):
{{
  "first_name": "string or null",
  "last_name": "string or null",
  "age": number or null,
  "gender": "Male" or "Female" or "Other" or null,
  "height": number in cm or null,
  "weight": number in kg or null,
  "blood_type": "A+" or "A-" or "B+" or "B-" or "AB+" or "AB-" or "O+" or "O-" or null,
  "phone": "string or null",
  "email": "string or null",
  "address": "string or null",
  "allergies": ["allergy1", "allergy2"] or [],
  "chronic_conditions": ["condition1", "condition2"] or []
}}

Rules:
- Extract names carefully (first and last name)
- Convert heights to cm (e.g., "5 feet 8 inches" = 173 cm)
- Convert weights to kg (e.g., "150 pounds" = 68 kg)
- Allergies and chronic conditions should be arrays
- Use exact blood type format
- Return valid JSON only
"""
    
    response = await generate_completion(prompt, system_prompt)
    
    try:
        # Extract JSON from response
        start = response.find('{')
        end = response.rfind('}') + 1
        if start >= 0 and end > start:
            json_str = response[start:end]
            data = json.loads(json_str)
            
            # Clean and validate the data
            cleaned_data = {
                "first_name": data.get("first_name"),
                "last_name": data.get("last_name"),
                "age": data.get("age"),
                "gender": data.get("gender"),
                "height": data.get("height"),
                "weight": data.get("weight"),
                "blood_type": data.get("blood_type"),
                "phone": data.get("phone"),
                "email": data.get("email"),
                "address": data.get("address"),
                "allergies": data.get("allergies", []) or [],
                "chronic_conditions": data.get("chronic_conditions", []) or []
            }
            
            return cleaned_data
        else:
            return {
                "error": "Could not parse patient information",
                "raw_response": response
            }
    except json.JSONDecodeError as e:
        return {
            "error": f"JSON parsing error: {str(e)}",
            "raw_response": response
        }
    except Exception as e:
        return {
            "error": f"Extraction error: {str(e)}",
            "raw_response": response
        }

async def refine_patient_info(existing_data: Dict[str, Any], additional_speech: str) -> Dict[str, Any]:
    """
    Refine or add to existing patient information with additional speech
    
    Args:
        existing_data: Current patient data
        additional_speech: Additional speech to extract from
    
    Returns:
        Updated patient information
    """
    system_prompt = """You are a medical data extraction AI. Update patient information with new details from speech.
    Merge new information with existing data. Return valid JSON."""
    
    existing_json = json.dumps(existing_data, indent=2)
    
    prompt = f"""Current patient information:
{existing_json}

Additional information from doctor:
"{additional_speech}"

Update the patient information with any new details mentioned. Keep existing values unless explicitly updated.
Return the complete updated JSON with the same structure.
"""
    
    response = await generate_completion(prompt, system_prompt)
    
    try:
        start = response.find('{')
        end = response.rfind('}') + 1
        if start >= 0 and end > start:
            json_str = response[start:end]
            updated_data = json.loads(json_str)
            return updated_data
        else:
            return existing_data
    except Exception as e:
        print(f"Error refining patient info: {e}")
        return existing_data





