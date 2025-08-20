from flask import Blueprint, request, jsonify
from utils import role_required
from ai.symptom_model import MODEL
from ai.report_analyzer import analyze_report

ai_bp = Blueprint("ai", __name__)


@ai_bp.post("/symptom-check")
@role_required(["patient", "doctor"]) 
def symptom_check():
    data = request.get_json(force=True)
    symptoms = data.get("symptoms", [])
    if not isinstance(symptoms, list) or not symptoms:
        return jsonify({"message": "Provide symptoms as non-empty list"}), 400
    results = MODEL.predict(symptoms)
    return jsonify({"predictions": results})


@ai_bp.post("/report-analyze")
@role_required(["diagnostic", "doctor", "patient"]) 
def report_analyze():
    data = request.get_json(force=True)
    content = data.get("content", "")
    if not content.strip():
        return jsonify({"message": "Report content required"}), 400
    result = analyze_report(content)
    return jsonify(result) 