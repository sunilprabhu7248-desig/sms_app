from models.user import db


class Student(db.Model):
    __tablename__ = 'students'

    id          = db.Column(db.Integer, primary_key=True)
    userid      = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    classid     = db.Column(db.Integer, db.ForeignKey('classes.id', ondelete='SET NULL'))
    class_name  = db.Column(db.String(100))   # free-text class name
    section     = db.Column(db.String(10))
    phone       = db.Column(db.String(20))
    address     = db.Column(db.String(300))
    parentname  = db.Column(db.String(100))
    parentphone = db.Column(db.String(20))
    photo       = db.Column(db.String(300))

    user  = db.relationship('User', backref=db.backref('student', cascade='all, delete-orphan'))
    cls   = db.relationship('ClassModel', backref='students')
    marks = db.relationship('Mark', backref='student', cascade='all, delete-orphan', passive_deletes=True)
