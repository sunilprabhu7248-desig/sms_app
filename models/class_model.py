from models.user import db

class ClassModel(db.Model):
    __tablename__ = 'classes'

    id        = db.Column(db.Integer, primary_key=True)
    name    = db.Column(db.String(100), unique=True, nullable=False)
    section = db.Column(db.String(10))
