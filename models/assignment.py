from models.user import db

class TeacherAssignment(db.Model):
    __tablename__ = 'teacher_assignments'

    id        = db.Column(db.Integer, primary_key=True)
    teacherid = db.Column(db.Integer, db.ForeignKey('teachers.id', ondelete='CASCADE'), nullable=False)
    subjectid = db.Column(db.Integer, db.ForeignKey('subjects.id', ondelete='CASCADE'), nullable=False)
    classid   = db.Column(db.Integer, db.ForeignKey('classes.id',  ondelete='CASCADE'), nullable=False)

    subject = db.relationship('Subject', backref=db.backref('assignments', passive_deletes=True))
    cls     = db.relationship('ClassModel', backref=db.backref('assignments', passive_deletes=True))
