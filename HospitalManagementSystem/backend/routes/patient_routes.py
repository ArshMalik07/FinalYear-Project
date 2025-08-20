from flask import Blueprint, request, jsonify, current_app, send_file
from flask_jwt_extended import get_jwt_identity
from utils import role_required, to_object_id
from datetime import datetime
from services.pdf_service import generate_prescription_pdf

patient_bp = Blueprint("patient", __name__)


@patient_bp.get("/me")
@role_required(["patient"]) 
def get_profile():
    db = current_app.db
    uid = get_jwt_identity()
    users = db["users"]
    user = users.find_one({"_id": to_object_id(uid)})
    if not user:
        return jsonify({"message": "Not found"}), 404
    return jsonify({
        "id": str(user["_id"]),
        "fullName": user.get("fullName"),
        "email": user.get("email"),
        "role": user.get("role"),
        "profile": user.get("profile", {})
    })


@patient_bp.put("/me")
@role_required(["patient"]) 
def update_profile():
    db = current_app.db
    uid = get_jwt_identity()
    payload = request.get_json(force=True)
    profile = payload.get("profile", {})
    # Support personal details fields directly at root under profile
    personal_fields = ["name", "age", "gender", "address", "contact", "emergencyContact"]
    for f in personal_fields:
        if f in payload:
            profile[f] = payload[f]
    db["users"].update_one({"_id": to_object_id(uid)}, {"$set": {"profile": profile}})
    return jsonify({"message": "Profile updated"})


@patient_bp.post("/appointments")
@role_required(["patient"]) 
def create_appointment():
    data = request.get_json(force=True)
    required = ["doctorId", "scheduleAt"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing fields"}), 400

    db = current_app.db
    uid = get_jwt_identity()
    appt = {
        "patientId": to_object_id(uid),
        "doctorId": to_object_id(data["doctorId"]),
        "scheduleAt": datetime.fromisoformat(data["scheduleAt"]),
        "status": "scheduled",
        "notes": data.get("notes", ""),
        "createdAt": datetime.utcnow(),
    }
    db["appointments"].insert_one(appt)
    return jsonify({"message": "Appointment created"}), 201


@patient_bp.get("/appointments")
@role_required(["patient"]) 
def list_appointments():
    db = current_app.db
    uid = get_jwt_identity()
    items = list(db["appointments"].find({"patientId": to_object_id(uid)}).sort("scheduleAt", 1))
    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["doctorId"] = str(it["doctorId"]) if it.get("doctorId") else None
        it["scheduleAt"] = it["scheduleAt"].isoformat() if it.get("scheduleAt") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


@patient_bp.get("/prescriptions")
@role_required(["patient"]) 
def list_prescriptions():
    db = current_app.db
    uid = get_jwt_identity()
    items = list(db["prescriptions"].find({"patientId": to_object_id(uid)}).sort("createdAt", -1))
    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["doctorId"] = str(it["doctorId"]) if it.get("doctorId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


@patient_bp.get("/prescriptions/<prescription_id>/pdf")
@role_required(["patient"]) 
def download_prescription_pdf(prescription_id: str):
    db = current_app.db
    uid = get_jwt_identity()
    pres = db["prescriptions"].find_one({"_id": to_object_id(prescription_id), "patientId": to_object_id(uid)})
    if not pres:
        return jsonify({"message": "Not found"}), 404
    patient = db["users"].find_one({"_id": to_object_id(uid)})
    doctor = db["users"].find_one({"_id": pres.get("doctorId")}) if pres.get("doctorId") else None
    pdf_io = generate_prescription_pdf(pres, doctor, patient)
    return send_file(pdf_io, mimetype="application/pdf", as_attachment=True, download_name=f"prescription_{prescription_id}.pdf")


@patient_bp.get("/billing")
@role_required(["patient"]) 
def list_billing():
    db = current_app.db
    uid = get_jwt_identity()
    items = list(db["billing"].find({"patientId": to_object_id(uid)}).sort("createdAt", -1))
    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items) 


# Medical history and insurance
@patient_bp.put("/me/medical-history")
@role_required(["patient"]) 
def update_medical_history():
    db = current_app.db
    uid = get_jwt_identity()
    history = request.get_json(force=True)
    db["users"].update_one({"_id": to_object_id(uid)}, {"$set": {"profile.medicalHistory": history}})
    return jsonify({"message": "Medical history updated"})


@patient_bp.put("/me/insurance")
@role_required(["patient"]) 
def update_insurance():
    db = current_app.db
    uid = get_jwt_identity()
    insurance = request.get_json(force=True)
    db["users"].update_one({"_id": to_object_id(uid)}, {"$set": {"profile.insurance": insurance}})
    return jsonify({"message": "Insurance updated"})


# Appointment management: cancel / reschedule
@patient_bp.put("/appointments/<appointment_id>/cancel")
@role_required(["patient"]) 
def cancel_appointment(appointment_id: str):
    db = current_app.db
    uid = get_jwt_identity()
    result = db["appointments"].update_one({"_id": to_object_id(appointment_id), "patientId": to_object_id(uid)}, {"$set": {"status": "cancelled"}})
    if result.matched_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Cancelled"})


@patient_bp.put("/appointments/<appointment_id>/reschedule")
@role_required(["patient"]) 
def reschedule_appointment(appointment_id: str):
    db = current_app.db
    uid = get_jwt_identity()
    schedule_at = request.get_json(force=True).get("scheduleAt")
    if not schedule_at:
        return jsonify({"message": "scheduleAt required"}), 400
    when = datetime.fromisoformat(schedule_at)
    result = db["appointments"].update_one({"_id": to_object_id(appointment_id), "patientId": to_object_id(uid)}, {"$set": {"scheduleAt": when, "status": "scheduled"}})
    if result.matched_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Rescheduled"})


# Doctors listing and availability (basic mock: list doctors with profile.specialization)
@patient_bp.get("/doctors")
@role_required(["patient"]) 
def list_doctors():
    db = current_app.db
    docs = list(db["users"].find({"role": "doctor"}, {"passwordHash": 0}).sort("fullName", 1))
    for d in docs:
        d["id"] = str(d.pop("_id"))
    return jsonify(docs)


@patient_bp.get("/availability/<doctor_id>")
@role_required(["patient"]) 
def get_doctor_availability(doctor_id: str):
    db = current_app.db
    start = request.args.get("from")
    end = request.args.get("to")
    query = {"doctorId": to_object_id(doctor_id)}
    if start and end:
        query["date"] = {"$gte": start, "$lte": end}
    items = list(db["availabilities"].find(query).sort("date", 1))
    for it in items:
        it["id"] = str(it.pop("_id"))
        it["doctorId"] = str(it["doctorId"]) if it.get("doctorId") else None
    return jsonify(items)


# Timeline of reports & prescriptions
@patient_bp.get("/timeline")
@role_required(["patient"]) 
def timeline():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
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


# Health logs (vitals)
@patient_bp.post("/health-logs")
@role_required(["patient"]) 
def add_health_log():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
    payload = request.get_json(force=True)
    payload.update({
        "patientId": uid,
        "createdAt": datetime.utcnow(),
    })
    db["health_logs"].insert_one(payload)
    return jsonify({"message": "Logged"}), 201


@patient_bp.get("/health-logs")
@role_required(["patient"]) 
def list_health_logs():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
    logs = list(db["health_logs"].find({"patientId": uid}).sort("createdAt", -1))
    for l in logs:
        l["id"] = str(l.pop("_id"))
        l["patientId"] = str(l["patientId"]) if l.get("patientId") else None
        l["createdAt"] = l["createdAt"].isoformat() if l.get("createdAt") else None
    return jsonify(logs)


# Reminders
@patient_bp.post("/reminders")
@role_required(["patient"]) 
def add_reminder():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
    payload = request.get_json(force=True)
    payload.update({"patientId": uid, "createdAt": datetime.utcnow()})
    db["reminders"].insert_one(payload)
    return jsonify({"message": "Reminder added"}), 201


@patient_bp.get("/reminders")
@role_required(["patient"]) 
def list_reminders():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
    items = list(db["reminders"].find({"patientId": uid}).sort("createdAt", -1))
    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


# Messages
@patient_bp.post("/messages")
@role_required(["patient"]) 
def send_message():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
    data = request.get_json(force=True)
    required = ["toUserId", "content"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing fields"}), 400
    msg = {"fromUserId": uid, "toUserId": to_object_id(data["toUserId"]), "content": data["content"], "createdAt": datetime.utcnow()}
    db["messages"].insert_one(msg)
    return jsonify({"message": "Sent"}), 201


@patient_bp.get("/messages")
@role_required(["patient"]) 
def list_messages():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
    items = list(db["messages"].find({"$or": [{"fromUserId": uid}, {"toUserId": uid}]}).sort("createdAt", -1))
    for it in items:
        it["id"] = str(it.pop("_id"))
        it["fromUserId"] = str(it["fromUserId"]) if it.get("fromUserId") else None
        it["toUserId"] = str(it["toUserId"]) if it.get("toUserId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


# Feedback
@patient_bp.post("/feedback")
@role_required(["patient"]) 
def add_feedback():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
    data = request.get_json(force=True)
    fb = {
        "patientId": uid,
        "entityType": data.get("entityType", "doctor"),
        "entityId": to_object_id(data.get("entityId")) if data.get("entityId") else None,
        "rating": int(data.get("rating", 5)),
        "comment": data.get("comment", ""),
        "createdAt": datetime.utcnow(),
    }
    db["feedback"].insert_one(fb)
    return jsonify({"message": "Feedback submitted"}), 201


# Notifications (read-only for now)
@patient_bp.get("/notifications")
@role_required(["patient"]) 
def list_notifications():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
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