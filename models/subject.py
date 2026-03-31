from models.user import db

class Subject(db.Model):
    __tablename__ = 'subjects'

    id      = db.Column(db.Integer, primary_key=True)
    name    = db.Column(db.String(100), nullable=False)
    code    = db.Column(db.String(20), unique=True, nullable=False)
    classid = db.Column(db.Integer, db.ForeignKey('classes.id', ondelete='CASCADE'))

    cls = db.relationship('ClassModel', backref=db.backref('subjects', passive_deletes=True))
