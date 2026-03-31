from models.user import db

class Mark(db.Model):
    __tablename__ = 'marks'

    id        = db.Column(db.Integer, primary_key=True)
    studentid = db.Column(db.Integer, db.ForeignKey('students.id', ondelete='CASCADE'), nullable=False)
    subjectid = db.Column(db.Integer, db.ForeignKey('subjects.id', ondelete='CASCADE'), nullable=False)
    teacherid = db.Column(db.Integer, db.ForeignKey('teachers.id', ondelete='CASCADE'), nullable=False)
    marks     = db.Column(db.Float, nullable=False)
    max_marks = db.Column(db.Float, default=100)
    exam_type = db.Column(db.String(50))

    subject = db.relationship('Subject', backref=db.backref('marks', passive_deletes=True))
