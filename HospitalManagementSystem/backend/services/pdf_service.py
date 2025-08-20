from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from datetime import datetime


def generate_prescription_pdf(prescription: dict, doctor: dict | None, patient: dict | None) -> BytesIO:
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    y = height - 50
    c.setFont("Helvetica-Bold", 16)
    c.drawString(50, y, "Prescription")
    y -= 30

    c.setFont("Helvetica", 10)
    if patient:
        c.drawString(50, y, f"Patient: {patient.get('fullName', '')}  |  ID: {str(patient.get('_id', ''))}")
        y -= 15
    if doctor:
        c.drawString(50, y, f"Doctor: {doctor.get('fullName', '')}  |  ID: {str(doctor.get('_id', ''))}")
        y -= 15

    created_at = prescription.get("createdAt")
    created_str = created_at.isoformat() if hasattr(created_at, 'isoformat') else str(created_at)
    c.drawString(50, y, f"Date: {created_str}")
    y -= 25

    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Diagnosis:")
    y -= 15
    c.setFont("Helvetica", 11)
    for line in str(prescription.get('diagnosis', 'N/A')).split('\n'):
        c.drawString(60, y, line)
        y -= 14

    y -= 10
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Medicines:")
    y -= 15
    c.setFont("Helvetica", 11)
    meds = prescription.get("medicines", [])
    if not meds:
        c.drawString(60, y, "No medicines listed")
        y -= 14
    else:
        for m in meds:
            line = f"- {m.get('name', 'Medicine')} | Dose: {m.get('dose', '')} | Freq: {m.get('frequency', '')} | Days: {m.get('days', '')}"
            c.drawString(60, y, line)
            y -= 14

    y -= 10
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Advice:")
    y -= 15
    c.setFont("Helvetica", 11)
    for line in str(prescription.get('advice', 'N/A')).split('\n'):
        c.drawString(60, y, line)
        y -= 14

    c.showPage()
    c.save()
    buffer.seek(0)
    return buffer
