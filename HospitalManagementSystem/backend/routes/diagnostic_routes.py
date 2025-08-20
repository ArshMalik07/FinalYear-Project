from flask import Blueprint, request, jsonify, current_app
from utils import role_required, to_object_id
from datetime import datetime

diagnostic_bp = Blueprint("diagnostic", __name__)


@diagnostic_bp.post("/reports")
@role_required(["diagnostic"]) 
def upload_report():
    data = request.get_json(force=True)
    required = ["patientId", "title", "content"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing fields"}), 400

    db = current_app.db
    report = {
        "patientId": to_object_id(data["patientId"]),
        "title": data["title"],
        "content": data["content"],
        "tags": data.get("tags", []),
        "createdAt": datetime.utcnow(),
    }
    db["reports"].insert_one(report)
    return jsonify({"message": "Report uploaded"}), 201


@diagnostic_bp.get("/reports/<patient_id>")
@role_required(["diagnostic", "doctor", "patient"]) 
def list_reports(patient_id: str):
    db = current_app.db
    items = list(db["reports"].find({"patientId": to_object_id(patient_id)}).sort("createdAt", -1))
    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items) 