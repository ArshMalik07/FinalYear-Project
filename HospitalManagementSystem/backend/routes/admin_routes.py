from flask import Blueprint, request, jsonify, current_app
from utils import role_required, to_object_id
from datetime import datetime

admin_bp = Blueprint("admin", __name__)


@admin_bp.get("/stats")
@role_required(["admin"]) 
def get_stats():
    db = current_app.db
    users = db["users"]
    counts = {
        "patients": users.count_documents({"role": "patient"}),
        "doctors": users.count_documents({"role": "doctor"}),
        "stores": users.count_documents({"role": "store"}),
        "diagnostics": users.count_documents({"role": "diagnostic"}),
        "appointments": db["appointments"].count_documents({}),
        "prescriptions": db["prescriptions"].count_documents({}),
        "reports": db["reports"].count_documents({}),
        "billing": db["billing"].count_documents({}),
        "medicines": db["medicines"].count_documents({}),
    }
    return jsonify(counts)


@admin_bp.get("/users")
@role_required(["admin"]) 
def list_users():
    db = current_app.db
    role = request.args.get("role")
    q = {}
    if role:
        q["role"] = role
    items = list(db["users"].find(q, {"passwordHash": 0}).sort("createdAt", -1))
    for it in items:
        it["id"] = str(it.pop("_id"))
    return jsonify(items)


@admin_bp.put("/users/<user_id>/status")
@role_required(["admin"]) 
def update_user_status(user_id: str):
    db = current_app.db
    is_active = bool(request.get_json(force=True).get("isActive", True))
    db["users"].update_one({"_id": to_object_id(user_id)}, {"$set": {"isActive": is_active}})
    return jsonify({"message": "Updated"}) 


@admin_bp.put("/users/<user_id>/role")
@role_required(["admin"]) 
def update_user_role(user_id: str):
    db = current_app.db
    new_role = request.get_json(force=True).get("role")
    if new_role not in ["admin", "doctor", "patient", "store", "diagnostic"]:
        return jsonify({"message": "Invalid role"}), 400
    db["users"].update_one({"_id": to_object_id(user_id)}, {"$set": {"role": new_role}})
    return jsonify({"message": "Role updated"})


@admin_bp.delete("/users/<user_id>")
@role_required(["admin"]) 
def delete_user(user_id: str):
    db = current_app.db
    res = db["users"].delete_one({"_id": to_object_id(user_id)})
    if res.deleted_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "User deleted"})


# Generic delete endpoints for key entities
@admin_bp.delete("/appointments/<appointment_id>")
@role_required(["admin"]) 
def delete_appointment(appointment_id: str):
    db = current_app.db
    res = db["appointments"].delete_one({"_id": to_object_id(appointment_id)})
    if res.deleted_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Appointment deleted"})


@admin_bp.delete("/prescriptions/<prescription_id>")
@role_required(["admin"]) 
def delete_prescription(prescription_id: str):
    db = current_app.db
    res = db["prescriptions"].delete_one({"_id": to_object_id(prescription_id)})
    if res.deleted_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Prescription deleted"})


@admin_bp.delete("/reports/<report_id>")
@role_required(["admin"]) 
def delete_report(report_id: str):
    db = current_app.db
    res = db["reports"].delete_one({"_id": to_object_id(report_id)})
    if res.deleted_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Report deleted"})


@admin_bp.delete("/medicines/<medicine_id>")
@role_required(["admin"]) 
def delete_medicine(medicine_id: str):
    db = current_app.db
    res = db["medicines"].delete_one({"_id": to_object_id(medicine_id)})
    if res.deleted_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Medicine deleted"})


@admin_bp.delete("/billing/<bill_id>")
@role_required(["admin"]) 
def delete_bill(bill_id: str):
    db = current_app.db
    res = db["billing"].delete_one({"_id": to_object_id(bill_id)})
    if res.deleted_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Bill deleted"})