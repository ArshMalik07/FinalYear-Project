from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import get_jwt_identity, get_jwt

from utils import role_required, to_object_id
from datetime import datetime

doctor_bp = Blueprint("doctor", __name__)


@doctor_bp.get("/appointments")
@role_required(["doctor"]) 
def list_doctor_appointments():
    db = current_app.db
    uid = get_jwt_identity()
    claims = get_jwt()
    role = claims.get("role")
    # Admin can view appointments for any doctor using ?doctorId=
    target_doctor_id = request.args.get("doctorId") if role == "admin" else None
    doctor_oid = to_object_id(target_doctor_id) if target_doctor_id else to_object_id(uid)
    items = list(db["appointments"].find({"doctorId": doctor_oid}).sort("scheduleAt", 1))

    for it in items:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["doctorId"] = str(it["doctorId"]) if it.get("doctorId") else None
        it["scheduleAt"] = it["scheduleAt"].isoformat() if it.get("scheduleAt") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
    return jsonify(items)


@doctor_bp.put("/appointments/<appointment_id>/status")
@role_required(["doctor"]) 
def update_appointment_status(appointment_id: str):
    db = current_app.db
    uid = get_jwt_identity()
    claims = get_jwt()
    role = claims.get("role")
    status = request.get_json(force=True).get("status")
    if status not in ["scheduled", "completed", "cancelled"]:
        return jsonify({"message": "Invalid status"}), 400
    query = {"_id": to_object_id(appointment_id)}
    # Only restrict by doctorId for non-admins
    if role != "admin":
        query["doctorId"] = to_object_id(uid)
    db["appointments"].update_one(query, {"$set": {"status": status}})
    return jsonify({"message": "Updated"})


@doctor_bp.post("/prescriptions")
@role_required(["doctor"]) 
def create_prescription():
    data = request.get_json(force=True)
    required = ["patientId", "diagnosis", "medicines"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing fields"}), 400

    db = current_app.db
    uid = get_jwt_identity()
    pres = {
        "patientId": to_object_id(data["patientId"]),
        "doctorId": to_object_id(uid),
        "diagnosis": data["diagnosis"],
        "medicines": data.get("medicines", []),
        "advice": data.get("advice", ""),
        "createdAt": datetime.utcnow(),
    }
    db["prescriptions"].insert_one(pres)
    return jsonify({"message": "Prescription uploaded"}), 201 


# Availability management
@doctor_bp.post("/availability")
@role_required(["doctor"]) 
def set_availability():
    db = current_app.db
    uid = get_jwt_identity()
    claims = get_jwt()
    role = claims.get("role")
    payload = request.get_json(force=True)
    # Supports single day upsert: { date: 'YYYY-MM-DD', slots: ['09:00','09:30', ...] }
    date_str = payload.get("date")
    slots = payload.get("slots", [])
    if not date_str or not isinstance(slots, list):
        return jsonify({"message": "date and slots[] required"}), 400
    # Admin can set availability for a specific doctorId passed in payload
    target_doctor_id = payload.get("doctorId") if role == "admin" else None
    doctor_oid = to_object_id(target_doctor_id) if target_doctor_id else to_object_id(uid)
    db["availabilities"].update_one(
        {"doctorId": doctor_oid, "date": date_str},
        {"$set": {"slots": slots, "updatedAt": datetime.utcnow()}, "$setOnInsert": {"doctorId": doctor_oid, "date": date_str, "createdAt": datetime.utcnow()}},
        upsert=True,
    )
    return jsonify({"message": "Availability saved"})


@doctor_bp.get("/availability")
@role_required(["doctor"]) 
def get_availability():
    db = current_app.db
    uid = get_jwt_identity()
    claims = get_jwt()
    role = claims.get("role")
    start = request.args.get("from")
    end = request.args.get("to")
    # Admin can query a specific doctor using ?doctorId=
    target_doctor_id = request.args.get("doctorId") if role == "admin" else None
    doctor_oid = to_object_id(target_doctor_id) if target_doctor_id else to_object_id(uid)
    query = {"doctorId": doctor_oid}
    if start and end:
        query["date"] = {"$gte": start, "$lte": end}
    items = list(db["availabilities"].find(query).sort("date", 1))

    for it in items:
        it["id"] = str(it.pop("_id"))
        it["doctorId"] = str(it["doctorId"]) if it.get("doctorId") else None
    return jsonify(items)


@doctor_bp.get("/patient/<patient_id>")
@role_required(["doctor"]) 
def get_patient_profile(patient_id: str):
    db = current_app.db
    patient = db["users"].find_one({"_id": to_object_id(patient_id), "role": "patient"}, {"passwordHash": 0})
    if not patient:
        return jsonify({"message": "Not found"}), 404
    patient["id"] = str(patient.pop("_id"))
    return jsonify(patient)


@doctor_bp.get("/patients")
@role_required(["doctor"]) 
def list_my_patients():
    db = current_app.db
    uid = to_object_id(get_jwt_identity())
    claims = get_jwt()
    role = claims.get("role")
    # Admin can list patients for a particular doctor using ?doctorId=
    target_doctor_id = request.args.get("doctorId") if role == "admin" else None
    doctor_oid = to_object_id(target_doctor_id) if target_doctor_id else uid
    appts = list(db["appointments"].find({"doctorId": doctor_oid}, {"patientId": 1}))

    patient_ids = sorted(list({a.get("patientId") for a in appts if a.get("patientId")}))
    patients = list(db["users"].find({"_id": {"$in": patient_ids}}, {"passwordHash": 0}).sort("fullName", 1))
    for p in patients:
        p["id"] = str(p.pop("_id"))
    return jsonify(patients)