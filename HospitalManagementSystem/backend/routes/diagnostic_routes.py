from flask import Blueprint, request, jsonify, current_app
from utils import role_required, to_object_id
from datetime import datetime, date
from bson import ObjectId
from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from ai.report_analyzer import analyze_report

diagnostic_bp = Blueprint("diagnostic", __name__)


# ----------------------------- Patient Lookup -----------------------------
@diagnostic_bp.get("/patients/search")
@role_required(["doctor", "diagnostic", "admin", "store"])
def search_patients():
    q = (request.args.get("q") or "").strip()
    if not q or len(q) < 2:
        return jsonify([])
    db = current_app.db
    regex = {"$regex": q, "$options": "i"}
    cur = db["users"].find({
        "role": "patient",
        "$or": [
            {"fullName": regex},
            {"email": regex},
            {"profile.phone": regex},
        ]
    }, {"passwordHash": 0}).limit(10)
    items = []
    for u in cur:
        items.append({
            "id": str(u.get("_id")),
            "fullName": u.get("fullName"),
            "email": u.get("email"),
        })
    return jsonify(items)


# ----------------------------- Reports (existing minimal endpoints) -----------------------------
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
        "aiInsights": data.get("aiInsights", {}),
        "createdAt": datetime.utcnow(),
        "finalized": False,
        "pdfUrl": None,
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


@diagnostic_bp.get("/reports/view/<report_id>")
@role_required(["diagnostic", "doctor", "patient", "admin"]) 
def view_report(report_id: str):
    db = current_app.db
    rep = db["reports"].find_one({"_id": to_object_id(report_id)})
    if not rep:
        return jsonify({"message": "Not found"}), 404
    rep["id"] = str(rep.pop("_id"))
    rep["patientId"] = str(rep["patientId"]) if rep.get("patientId") else None
    rep["createdAt"] = rep["createdAt"].isoformat() if rep.get("createdAt") else None
    return jsonify(rep)


@diagnostic_bp.post("/reports/analyze")
@role_required(["diagnostic", "doctor", "patient"]) 
def analyze_report_content():
    data = request.get_json(force=True)
    content = data.get("content", "").strip()
    if not content:
        return jsonify({"message": "Report content required"}), 400
    result = analyze_report(content)
    return jsonify(result)


@diagnostic_bp.post("/reports/<report_id>/finalize")
@role_required(["diagnostic", "admin"]) 
def finalize_report(report_id: str):
    db = current_app.db
    rep = db["reports"].find_one({"_id": to_object_id(report_id)})
    if not rep:
        return jsonify({"message": "Not found"}), 404

    # Generate a simple PDF (stored as bytes in DB for demo; in prod, upload to object storage)
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    y = height - 50
    c.setFont("Helvetica-Bold", 16)
    c.drawString(50, y, rep.get("title", "Diagnostic Report"))
    y -= 25
    c.setFont("Helvetica", 10)
    created_at = rep.get("createdAt")
    created_str = created_at.isoformat() if hasattr(created_at, 'isoformat') else str(created_at)
    c.drawString(50, y, f"Created: {created_str}")
    y -= 18
    c.setFont("Helvetica", 11)
    for line in str(rep.get("content", "")).split('\n'):
        c.drawString(50, y, line)
        y -= 14
        if y < 60:
            c.showPage()
            y = height - 50
            c.setFont("Helvetica", 11)
    c.showPage()
    c.save()
    buffer.seek(0)
    pdf_bytes = buffer.getvalue()

    db["reports"].update_one({"_id": rep["_id"]}, {"$set": {"finalized": True, "pdfBytes": pdf_bytes}})
    return jsonify({"message": "Report finalized"})


# ----------------------------- Orders -----------------------------
@diagnostic_bp.post("/orders")
@role_required(["doctor"]) 
def create_order():
    data = request.get_json(force=True)
    required = ["patientId", "tests"]
    if not all(k in data for k in required) or not isinstance(data.get("tests"), list) or not data.get("tests"):
        return jsonify({"message": "Invalid payload"}), 400

    doc = {
        "patientId": to_object_id(data["patientId"]),
        "doctorId": to_object_id(data.get("doctorId")) if data.get("doctorId") else None,
        "tests": data["tests"],  # [{type, modality?, urgency?}]
        "priority": data.get("priority", "normal"),
        "status": "pending",
        "notes": data.get("notes", ""),
        "insurance": data.get("insurance"),
        "createdAt": datetime.utcnow(),
    }
    db = current_app.db
    db["diagnostic_orders"].insert_one(doc)
    return jsonify({"message": "Order created"}), 201


@diagnostic_bp.get("/orders/patient/<patient_id>")
@role_required(["patient", "doctor", "diagnostic", "admin"]) 
def list_orders_by_patient(patient_id: str):
    db = current_app.db
    cur = db["diagnostic_orders"].find({"patientId": to_object_id(patient_id)}).sort("createdAt", -1)
    items = []
    for it in cur:
        it["id"] = str(it.pop("_id"))
        it["patientId"] = str(it["patientId"]) if it.get("patientId") else None
        it["doctorId"] = str(it["doctorId"]) if it.get("doctorId") else None
        it["createdAt"] = it["createdAt"].isoformat() if it.get("createdAt") else None
        items.append(it)
    return jsonify(items)


@diagnostic_bp.patch("/orders/<order_id>/status")
@role_required(["diagnostic", "admin"]) 
def update_order_status(order_id: str):
    data = request.get_json(force=True)
    status = data.get("status")
    if status not in ["pending", "scheduled", "in_progress", "completed", "cancelled"]:
        return jsonify({"message": "Invalid status"}), 400
    db = current_app.db
    res = db["diagnostic_orders"].update_one({"_id": to_object_id(order_id)}, {"$set": {"status": status}})
    if res.matched_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Updated"})


# ----------------------------- Slots & Scheduling -----------------------------
@diagnostic_bp.post("/slots")
@role_required(["admin"]) 
def create_slot():
    data = request.get_json(force=True)
    required = ["machineId", "date", "startTime", "endTime", "capacity"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing fields"}), 400
    slot = {
        "machineId": data["machineId"],
        "modality": data.get("modality"),
        "date": data["date"],  # YYYY-MM-DD
        "startTime": data["startTime"],  # HH:MM
        "endTime": data["endTime"],
        "capacity": int(data["capacity"]),
        "bookedCount": 0,
        "status": "open",
        "createdAt": datetime.utcnow(),
    }
    db = current_app.db
    db["diagnostic_slots"].insert_one(slot)
    return jsonify({"message": "Slot created"}), 201


@diagnostic_bp.get("/slots")
@role_required(["patient", "doctor", "diagnostic", "admin"]) 
def list_slots():
    modality = request.args.get("modality")
    date_q = request.args.get("date")
    db = current_app.db
    query = {"status": "open"}
    if modality:
        query["modality"] = modality
    if date_q:
        query["date"] = date_q
    cur = db["diagnostic_slots"].find(query).sort([("date", 1), ("startTime", 1)])
    items = []
    for it in cur:
        it["id"] = str(it.pop("_id"))
        items.append(it)
    return jsonify(items)


@diagnostic_bp.post("/orders/<order_id>/schedule")
@role_required(["patient", "diagnostic"]) 
def schedule_test(order_id: str):
    data = request.get_json(force=True)
    slot_id = data.get("slotId")
    if not slot_id:
        return jsonify({"message": "slotId required"}), 400
    db = current_app.db
    slot = db["diagnostic_slots"].find_one({"_id": to_object_id(slot_id)})
    if not slot or slot.get("status") != "open":
        return jsonify({"message": "Invalid slot"}), 400
    if int(slot.get("bookedCount", 0)) >= int(slot.get("capacity", 0)):
        return jsonify({"message": "Slot full"}), 409
    # Reserve
    db["diagnostic_slots"].update_one({"_id": slot["_id"]}, {"$inc": {"bookedCount": 1}})
    db["diagnostic_orders"].update_one({"_id": to_object_id(order_id)}, {"$set": {"status": "scheduled", "scheduledAt": datetime.utcnow(), "slotId": slot["_id"]}})
    return jsonify({"message": "Scheduled"})


# ----------------------------- Samples -----------------------------
def _generate_sample_code() -> str:
    return f"SMP-{ObjectId()}"


@diagnostic_bp.post("/samples")
@role_required(["diagnostic"]) 
def create_sample():
    data = request.get_json(force=True)
    required = ["orderId", "testId", "type", "collectionMode"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing fields"}), 400
    sample = {
        "sampleCode": _generate_sample_code(),
        "orderId": to_object_id(data["orderId"]),
        "testId": to_object_id(data["testId"]) if data.get("testId") else None,
        "patientId": to_object_id(data.get("patientId")) if data.get("patientId") else None,
        "type": data["type"],
        "collectionMode": data["collectionMode"],  # onsite|home
        "address": data.get("address"),
        "status": "pending",
        "chainOfCustody": [],
        "createdAt": datetime.utcnow(),
    }
    db = current_app.db
    db["samples"].insert_one(sample)
    return jsonify({"sampleCode": sample["sampleCode"]}), 201


@diagnostic_bp.patch("/samples/<sample_id>/status")
@role_required(["diagnostic"]) 
def update_sample_status(sample_id: str):
    data = request.get_json(force=True)
    status = data.get("status")
    if status not in ["pending", "collected", "in_transit", "received", "processing", "tested", "archived"]:
        return jsonify({"message": "Invalid status"}), 400
    db = current_app.db
    res = db["samples"].update_one({"_id": to_object_id(sample_id)}, {"$set": {"status": status}, "$push": {"chainOfCustody": {"status": status, "at": datetime.utcnow()}}})
    if res.matched_count == 0:
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Updated"})


@diagnostic_bp.get("/samples/code/<sample_code>/trace")
@role_required(["diagnostic", "admin"]) 
def trace_sample(sample_code: str):
    db = current_app.db
    s = db["samples"].find_one({"sampleCode": sample_code})
    if not s:
        return jsonify({"message": "Not found"}), 404
    s["id"] = str(s.pop("_id"))
    s["orderId"] = str(s["orderId"]) if s.get("orderId") else None
    s["testId"] = str(s["testId"]) if s.get("testId") else None
    s["patientId"] = str(s["patientId"]) if s.get("patientId") else None
    return jsonify(s)


# ----------------------------- Billing (stubs) -----------------------------
@diagnostic_bp.post("/billing/<order_id>/generate")
@role_required(["admin", "diagnostic"]) 
def generate_bill(order_id: str):
    db = current_app.db
    order = db["diagnostic_orders"].find_one({"_id": to_object_id(order_id)})
    if not order:
        return jsonify({"message": "Order not found"}), 404
    # Simple pricing: each test = 100 units; urgent multiplier 1.25, emergency 1.5
    base = 100 * len(order.get("tests", []))
    priority = order.get("priority", "normal")
    mult = 1.0 if priority == "normal" else (1.25 if priority == "urgent" else 1.5)
    total = round(base * mult, 2)
    bill = {
        "patientId": order.get("patientId"),
        "orderId": order["_id"],
        "items": order.get("tests", []),
        "subtotal": base,
        "discounts": [],
        "tax": 0,
        "total": total,
        "status": "unpaid",
        "createdAt": datetime.utcnow(),
    }
    db["billing"].insert_one(bill)
    return jsonify({"message": "Bill generated", "total": total})


@diagnostic_bp.get("/billing/<order_id>")
@role_required(["patient", "doctor", "admin", "diagnostic"]) 
def get_bill(order_id: str):
    db = current_app.db
    bill = db["billing"].find_one({"orderId": to_object_id(order_id)})
    if not bill:
        return jsonify({"message": "Not found"}), 404
    bill["id"] = str(bill.pop("_id"))
    bill["orderId"] = str(bill["orderId"]) if bill.get("orderId") else None
    bill["patientId"] = str(bill["patientId"]) if bill.get("patientId") else None
    return jsonify(bill)