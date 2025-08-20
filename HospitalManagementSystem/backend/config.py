import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "change_this_secret")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change_this_jwt_secret")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=12)
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/hms_db")
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000")
    ENVIRONMENT = os.getenv("ENVIRONMENT", "development")

    @staticmethod
    def cors_origins_list():
        return [o.strip() for o in Config.CORS_ORIGINS.split(",") if o.strip()] 