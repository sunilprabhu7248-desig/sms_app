import secrets
import string

from flask import Blueprint, render_template, redirect, url_for, request, jsonify, current_app
from flask_login import login_user, logout_user, login_required, current_user
from flask_mail import Message

from models.user    import db, User
from models.teacher import Teacher
from models.student import Student

auth_bp = Blueprint('auth', __name__)


#Helpers 

def generate_password(length=8):
    chars = string.ascii_letters + string.digits
    return ''.join(secrets.choice(chars) for _ in range(length))


def send_credentials_email(name, email, password):
    """Send login credentials by email. Fails silently if mail is not configured."""
    try:
        mail = current_app.extensions['mail']
        msg = Message('School Login Credentials', recipients=[email])
        msg.body = (
            f"Hello {name},\n\n"
            f"Your login credentials:\n"
            f"Email:    {email}\n"
            f"Password: {password}\n\n"
            "Please log in and change your password."
        )
        mail.send(msg)
    except Exception:
        pass


# ── Page routes ────────────────────────────────────────────────────────────────

@auth_bp.route('/login')
def login():
    return render_template('public/login.html')


@auth_bp.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('public.index'))


# ── API routes ─────────────────────────────────────────────────────────────────

@auth_bp.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Invalid request'}), 400

    email    = data.get('email', '').strip()
    password = data.get('password', '').strip()

    if not email or not password:
        return jsonify({'success': False, 'message': 'Please fill all fields'}), 400

    user = User.query.filter_by(email=email).first()
    if user and user.check_password(password):
        login_user(user)
        if user.role == 'admin':
            return jsonify({'success': True, 'redirect': url_for('admin.dashboard')})
        if user.role == 'teacher':
            return jsonify({'success': True, 'redirect': url_for('teacher.dashboard')})
        if user.role == 'student':
            return jsonify({'success': True, 'redirect': url_for('student.dashboard')})

    return jsonify({'success': False, 'message': 'Invalid email or password'}), 401


@auth_bp.route('/api/forgot-password', methods=['POST'])
def api_forgot_password():
    data  = request.get_json()
    email = data.get('email', '').strip() if data else ''

    if not email:
        return jsonify({'success': False, 'message': 'Email is required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        # Don't reveal whether the email exists - show success-like message
        return jsonify({'success': True, 'message': 'Email sent successfully. Check your mail.'})

    new_password = generate_password()
    user.set_password(new_password)
    db.session.commit()
    send_credentials_email(user.name, email, new_password)
    return jsonify({'success': True, 'message': 'Email sent successfully. Check your mail.'})


@auth_bp.route('/api/register', methods=['POST'])
def api_register():
    # Self-registration is disabled. All users must be created by an admin.
    return jsonify({
        'success': False,
        'message': 'Registration is disabled. Please contact the admin to get your login credentials.'
    }), 403
