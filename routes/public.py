from flask import Blueprint, render_template, request, jsonify
from models.teacher import Teacher

public_bp = Blueprint('public', __name__)


@public_bp.route('/')
def index():
    return render_template('public/index.html')


@public_bp.route('/about')
def about():
    return render_template('public/about.html')


@public_bp.route('/faculty')
def faculty():
    teachers = Teacher.query.all()
    return render_template('public/faculty.html', teachers=teachers)


@public_bp.route('/contact')
def contact():
    return render_template('public/contact.html')


@public_bp.route('/api/feedback', methods=['POST'])
def submit_feedback():
    from models.user import db
    from models.feedback import Feedback

    data    = request.get_json() or {}
    name    = (data.get('name') or '').strip()
    email   = (data.get('email') or '').strip()
    phone   = (data.get('phone') or '').strip()
    subject = (data.get('subject') or '').strip()
    message = (data.get('message') or '').strip()

    if not name:
        return jsonify({'error': 'Name is required.'}), 400
    if not email or '@' not in email:
        return jsonify({'error': 'A valid email is required.'}), 400

    fb = Feedback(name=name, email=email, phone=phone, subject=subject, message=message)
    db.session.add(fb)
    db.session.commit()
    return jsonify({'success': True})
