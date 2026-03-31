from models.user import db


class Teacher(db.Model):
    __tablename__ = 'teachers'

    id            = db.Column(db.Integer, primary_key=True)
    userid        = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    phone         = db.Column(db.String(20))
    qualification = db.Column(db.String(200))
    experience    = db.Column(db.Integer, default=0)
    address       = db.Column(db.String(300))
    photo         = db.Column(db.String(300))

    user        = db.relationship('User', backref=db.backref('teacher', cascade='all, delete-orphan'))
    assignments = db.relationship('TeacherAssignment', backref='teacher', cascade='all, delete-orphan', passive_deletes=True)
    marks       = db.relationship('Mark', backref='teacher', cascade='all, delete-orphan', passive_deletes=True)
