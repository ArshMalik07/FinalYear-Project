from functools import wraps
from flask import request, current_app, jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt
from werkzeug.security import generate_password_hash, check_password_hash
from bson import ObjectId
from typing import List, Optional
import smtplib
from email.message import EmailMessage
import secrets
import hashlib
from datetime import datetime, timedelta


def hash_password(plain_password: str) -> str:
    return generate_password_hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return check_password_hash(hashed_password, plain_password)


def role_required(allowed_roles: List[str]):
    """Decorator to enforce role-based access.

    Admin users are granted access to all endpoints guarded by this decorator
    regardless of the specific roles required by the route.
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            claims = get_jwt()
            role = claims.get("role")
            # Admin bypass: admins have access to all modules
            if role == "admin":
                return fn(*args, **kwargs)
            if role not in allowed_roles:
                return jsonify({"message": "Forbidden"}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def to_object_id(id_str: str) -> Optional[ObjectId]:
    try:
        return ObjectId(id_str)
    except Exception:
        return None


def generate_reset_token() -> str:
    """Generate a cryptographically secure token for password reset."""
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def send_email(to_email: str, subject: str, html_body: str, text_body: Optional[str] = None) -> None:
    """Send an email using SMTP settings from Flask config.
    Fails silently in development if SMTP is not configured.
    """
    cfg = current_app.config
    host = cfg.get("SMTP_HOST")
    username = cfg.get("SMTP_USERNAME")
    password = cfg.get("SMTP_PASSWORD")
    from_email = cfg.get("SMTP_FROM_EMAIL")
    port = int(cfg.get("SMTP_PORT", 587))
    use_tls = bool(cfg.get("SMTP_USE_TLS", True))

    if not host or not username or not password:
        current_app.logger.warning("SMTP not configured; skipping email send to %s", to_email)
        return

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = from_email
    msg["To"] = to_email
    if text_body:
        msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(host, port) as server:
            if use_tls:
                server.starttls()
            server.login(username, password)
            server.send_message(msg)
    except Exception as e:
        # Log and fail silently to avoid breaking user flows. The caller returns a generic message.
        try:
            current_app.logger.error("Failed to send email to %s: %s", to_email, str(e))
        except Exception:
            pass
        return


def create_password_reset_record(user_id: str, token: str, ttl_minutes: int = 30) -> None:
    db = current_app.db
    tokens = db["password_reset_tokens"]
    # Invalidate existing tokens for this user
    tokens.update_many({"userId": user_id, "usedAt": {"$exists": False}}, {"$set": {"usedAt": datetime.utcnow()}})
    tokens.insert_one({
        "userId": user_id,
        "tokenHash": hash_token(token),
        "createdAt": datetime.utcnow(),
        "expiresAt": datetime.utcnow() + timedelta(minutes=ttl_minutes),
    })


def validate_and_consume_reset_token(token: str) -> Optional[str]:
    db = current_app.db
    tokens = db["password_reset_tokens"]
    doc = tokens.find_one({
        "tokenHash": hash_token(token),
        "expiresAt": {"$gt": datetime.utcnow()},
        "usedAt": {"$exists": False},
    })
    if not doc:
        return None
    tokens.update_one({"_id": doc["_id"]}, {"$set": {"usedAt": datetime.utcnow()}})
    return doc.get("userId")