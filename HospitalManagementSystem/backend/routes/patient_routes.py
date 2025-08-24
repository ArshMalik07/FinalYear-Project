from flask import Blueprint, request, jsonify, current_app, send_file
from flask_jwt_extended import get_jwt_identity, get_jwt

from utils import role_required, to_object_id
from datetime import datetime
from services.pdf_service import generate_prescription_pdf

patient_bp = Blueprint("patient", __name__)

# ... (rest of the code remains the same)

@patient_bp.get("/appointments")
@role_required(["patient", "admin"]) 
def list_appointments():
    db = current_app.db
    claims = get_jwt()
    role = claims.get("role")
    raw_uid = get_jwt_identity()
    target_patient_id = request.args.get("patientId") if role == "admin" else None
    uid = to_object_id(target_patient_id) if target_patient_id else to_object_id(raw_uid)
    items = list(db["appointments"].find({"patientId": uid}).sort("scheduleAt", 1))

    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["doctorId"] = str(it["doctorId"]) if it.get("doctorId") else None
        it["scheduleAt"] = it["scheduleAt"].isoformat() if it.get("scheduleAt") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


@patient_bp.get("/prescriptions")
@role_required(["patient", "admin"]) 
def list_prescriptions():
    db = current_app.db
    claims = get_jwt()
    role = claims.get("role")
    raw_uid = get_jwt_identity()
    target_patient_id = request.args.get("patientId") if role == "admin" else None
    uid = to_object_id(target_patient_id) if target_patient_id else to_object_id(raw_uid)
    items = list(db["prescriptions"].find({"patientId": uid}).sort("createdAt", -1))

    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["doctorId"] = str(it["doctorId"]) if it.get("doctorId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


@patient_bp.get("/prescriptions/<prescription_id>/pdf")
@role_required(["patient", "admin"]) 
def download_prescription_pdf(prescription_id: str):
    db = current_app.db
    claims = get_jwt()
    role = claims.get("role")
    query = {"_id": to_object_id(prescription_id)}
    # Only enforce patientId ownership for non-admins
    if role != "admin":
        query["patientId"] = to_object_id(get_jwt_identity())
    pres = db["prescriptions"].find_one(query)

    if not pres:
        return jsonify({"message": "Not found"}), 404
    # Determine which patient to load into the PDF
    patient_id_for_pdf = pres.get("patientId") if role == "admin" else to_object_id(get_jwt_identity())
    patient = db["users"].find_one({"_id": patient_id_for_pdf})
    doctor = db["users"].find_one({"_id": pres.get("doctorId")}) if pres.get("doctorId") else None
    pdf_io = generate_prescription_pdf(pres, doctor, patient)
    return send_file(pdf_io, mimetype="application/pdf", as_attachment=True, download_name=f"prescription_{prescription_id}.pdf")


@patient_bp.get("/billing")
@role_required(["patient", "admin"]) 
def list_billing():
    db = current_app.db
    claims = get_jwt()
    role = claims.get("role")
    raw_uid = get_jwt_identity()
    target_patient_id = request.args.get("patientId") if role == "admin" else None
    uid = to_object_id(target_patient_id) if target_patient_id else to_object_id(raw_uid)
    items = list(db["billing"].find({"patientId": uid}).sort("createdAt", -1))

    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


# ... (rest of the code remains the same)

@patient_bp.get("/timeline")
@role_required(["patient", "admin"]) 
def timeline():
    db = current_app.db
    claims = get_jwt()
    role = claims.get("role")
    raw_uid = get_jwt_identity()
    target_patient_id = request.args.get("patientId") if role == "admin" else None
    uid = to_object_id(target_patient_id) if target_patient_id else to_object_id(raw_uid)

    items = []
    for p in db["prescriptions"].find({"patientId": uid}):
        items.append({
            "type": "prescription",
            "id": str(p["_id"]),
            "createdAt": p.get("createdAt").isoformat() if p.get("createdAt") else None,
            "doctorId": str(p.get("doctorId")) if p.get("doctorId") else None,
        })
    for r in db["reports"].find({"patientId": uid}):
        items.append({
            "type": "report",
            "id": str(r["_id"]),
            "createdAt": r.get("createdAt").isoformat() if r.get("createdAt") else None,
            "title": r.get("title"),
        })
    items.sort(key=lambda x: x.get("createdAt") or "", reverse=True)
    return jsonify(items)


@patient_bp.get("/health-logs")
@role_required(["patient", "admin"]) 
def list_health_logs():
    db = current_app.db
    claims = get_jwt()
    role = claims.get("role")
    raw_uid = get_jwt_identity()
    target_patient_id = request.args.get("patientId") if role == "admin" else None
    uid = to_object_id(target_patient_id) if target_patient_id else to_object_id(raw_uid)
    logs = list(db["health_logs"].find({"patientId": uid}).sort("createdAt", -1))

    for l in logs:
        l["id"] = str(l.pop("_id"))
        l["patientId"] = str(l["patientId"]) if l.get("patientId") else None
        l["createdAt"] = l["createdAt"].isoformat() if l.get("createdAt") else None
    return jsonify(logs)


@patient_bp.get("/reminders")
@role_required(["patient", "admin"]) 
def list_reminders():
    db = current_app.db
    claims = get_jwt()
    role = claims.get("role")
    raw_uid = get_jwt_identity()
    target_patient_id = request.args.get("patientId") if role == "admin" else None
    uid = to_object_id(target_patient_id) if target_patient_id else to_object_id(raw_uid)
    items = list(db["reminders"].find({"patientId": uid}).sort("createdAt", -1))

    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


@patient_bp.get("/messages")
@role_required(["patient", "admin"]) 
def list_messages():
    db = current_app.db
    claims = get_jwt()
    role = claims.get("role")
    raw_uid = get_jwt_identity()
    target_patient_id = request.args.get("patientId") if role == "admin" else None
    uid = to_object_id(target_patient_id) if target_patient_id else to_object_id(raw_uid)
    items = list(db["messages"].find({"$or": [{"fromUserId": uid}, {"toUserId": uid}]}).sort("createdAt", -1))

    for it in items:
        it["id"] = str(it.pop("_id"))
        it["fromUserId"] = str(it["fromUserId"]) if it.get("fromUserId") else None
        it["toUserId"] = str(it["toUserId"]) if it.get("toUserId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


@patient_bp.get("/notifications")
@role_required(["patient", "admin"]) 
def list_notifications():
    db = current_app.db
    claims = get_jwt()
    role = claims.get("role")
    raw_uid = get_jwt_identity()
    target_patient_id = request.args.get("patientId") if role == "admin" else None
    uid = to_object_id(target_patient_id) if target_patient_id else to_object_id(raw_uid)
    items = list(db["notifications"].find({"userId": uid}).sort("createdAt", -1))

    for it in items:
        it["id"] = str(it.pop("_id"))
        it["userId"] = str(it["userId"]) if it.get("userId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)

# Insurance claim request
@patient_bp.post("/insurance/claim")
@role_required(["patient"]) 
def insurance_claim():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
    data = request.get_json(force=True)
    claim = {
        "patientId": uid,
        "policyNumber": data.get("policyNumber"),
        "amount": float(data.get("amount", 0)),
        "status": "requested",
        "details": data.get("details", ""),
        "createdAt": datetime.utcnow(),
    }
    db["insurance_claims"].insert_one(claim)
    return jsonify({"message": "Claim requested"}), 201