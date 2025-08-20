from flask_jwt_extended import JWTManager
from flask_cors import CORS
from pymongo import MongoClient
from typing import Optional

jwt = JWTManager()

class Mongo:
    client: Optional[MongoClient] = None

    @classmethod
    def init_app(cls, app):
        cls.client = MongoClient(app.config["MONGO_URI"])  # connection pooling by driver
        app.mongo_client = cls.client
        app.db = cls.client.get_default_database()

cors = CORS 