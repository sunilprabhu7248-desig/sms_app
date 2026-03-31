import os
import secrets
import string
from functools import wraps

from flask import Blueprint, render_template, redirect, url_for, request, jsonify, current_app
from flask_login import login_required, current_user
from flask_mail import Message
from werkzeug.utils import secure_filename

from models.user       import db, User
from models.teacher    import Teacher
from models.student    import Student
from models.class_model import ClassModel
from models.subject    import Subject
from models.assignment import TeacherAssignment
from models.marks      import Mark
from models.feedback   import Feedback

admin_bp = Blueprint('admin', __name__)


# Helpers

def generate_password(length=8):
    chars = string.ascii_letters + string.digits
    return ''.join(secrets.choice(chars) for _ in range(length))


def send_credentials_email(name, email, password):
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


def _save_student_photo(file_obj, user_id):
    """Save uploaded photo, return relative path for DB storage."""
    upload_folder = os.path.join(
        os.path.dirname(os.path.dirname(__file__)), 'static', 'uploads', 'students'
    )
    os.makedirs(upload_folder, exist_ok=True)
    ext = os.path.splitext(secure_filename(file_obj.filename))[1].lower()
    if ext not in ('.jpg', '.jpeg', '.png', '.gif', '.webp'):
        return None
    fname = f'student_{user_id}{ext}'
    file_obj.save(os.path.join(upload_folder, fname))
    return f'uploads/students/{fname}'


def _save_teacher_photo(file_obj, user_id):
    upload_folder = os.path.join(
        os.path.dirname(os.path.dirname(__file__)), 'static', 'uploads', 'teachers'
    )
    os.makedirs(upload_folder, exist_ok=True)
    ext = os.path.splitext(secure_filename(file_obj.filename))[1].lower()
    if ext not in ('.jpg', '.jpeg', '.png', '.gif', '.webp'):
        return None
    fname = f'teacher_{user_id}{ext}'
    file_obj.save(os.path.join(upload_folder, fname))
    return f'uploads/teachers/{fname}'


def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not current_user.is_authenticated or current_user.role != 'admin':
            return redirect(url_for('public.index'))
        return f(*args, **kwargs)
    return decorated


def admin_api_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not current_user.is_authenticated or current_user.role != 'admin':
            return jsonify({'error': 'Unauthorized'}), 403
        return f(*args, **kwargs)
    return decorated


# Dashboard 

@admin_bp.route('/admin/dashboard')
@login_required
@admin_required
def dashboard():
    stats = {
        'students'   : Student.query.count(),
        'teachers'   : Teacher.query.count(),
        'classes'    : ClassModel.query.count(),
        'subjects'   : Subject.query.count(),
        'assignments': TeacherAssignment.query.count(),
        'marks'      : Mark.query.count(),
    }
    return render_template('admin/dashboard.html', stats=stats)


# Teacher

@admin_bp.route('/admin/teachers')
@login_required
@admin_required
def manage_teachers():
    return render_template('admin/manage_teachers.html')


@admin_bp.route('/api/admin/teachers', methods=['GET', 'POST'])
@login_required
@admin_api_required
def api_teachers():
    if request.method == 'POST':
        is_form       = request.content_type and 'multipart/form-data' in request.content_type
        data          = request.form if is_form else (request.get_json() or {})
        name          = (data.get('name') or '').strip()
        email         = (data.get('email') or '').strip()
        phone         = (data.get('phone') or '').strip()
        qualification = (data.get('qualification') or '').strip()
        experience    = int(data.get('experience') or 0)
        address       = (data.get('address') or '').strip()

        if not name or not email or len(phone) < 10:
            return jsonify({'error': 'Name, email and phone (min 10 digits) are required'}), 400

        if User.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already exists'}), 400

        password = generate_password()
        user = User(name=name, email=email, role='teacher')
        user.set_password(password)
        db.session.add(user)
        db.session.flush()

        teacher = Teacher(
            userid=user.id, phone=phone, qualification=qualification,
            experience=experience, address=address
        )
        db.session.add(teacher)
        db.session.flush()

        photo_file = request.files.get('photo') if is_form else None
        if photo_file and photo_file.filename:
            path = _save_teacher_photo(photo_file, user.id)
            if path:
                teacher.photo = path

        db.session.commit()
        send_credentials_email(name, email, password)
        return jsonify({'success': True})

    result = []
    for t in Teacher.query.order_by(Teacher.id.asc()).all():
        if not t.user:
            continue
        assigned_class_ids = [a.classid for a in t.assignments]
        student_count = Student.query.filter(
            Student.classid.in_(assigned_class_ids)
        ).count() if assigned_class_ids else 0

        result.append({
            'id'           : t.id,
            'name'         : t.user.name,
            'email'        : t.user.email,
            'phone'        : t.phone or '',
            'qualification': t.qualification or '',
            'experience'   : t.experience or 0,
            'address'      : t.address or '',
            'photo'        : t.photo or '',
            'student_count': student_count,
            'class_count'  : len(set(assigned_class_ids)),
        })
    return jsonify(result)


@admin_bp.route('/api/admin/teachers/<int:tid>', methods=['PUT', 'DELETE'])
@login_required
@admin_api_required
def api_teacher_detail(tid):
    teacher = Teacher.query.get(tid)
    if not teacher:
        return jsonify({'error': 'Teacher not found'}), 404

    if request.method == 'DELETE':
        user = User.query.get(teacher.userid)
        if user:
            db.session.delete(user)
        else:
            db.session.delete(teacher)
        db.session.commit()
        return jsonify({'success': True})

    is_form = request.content_type and 'multipart/form-data' in request.content_type
    data = request.form if is_form else (request.get_json() or {})
    user = User.query.get(teacher.userid)
    if user:
        user.name  = (data.get('name') or user.name).strip()
        user.email = (data.get('email') or user.email).strip()
    teacher.phone         = (data.get('phone') or teacher.phone or '').strip()
    teacher.qualification = (data.get('qualification') or teacher.qualification or '').strip()
    teacher.experience    = int(data.get('experience') or teacher.experience or 0)
    teacher.address       = (data.get('address') or teacher.address or '').strip()

    photo_file = request.files.get('photo') if is_form else None
    if photo_file and photo_file.filename:
        path = _save_teacher_photo(photo_file, teacher.userid)
        if path:
            teacher.photo = path

    db.session.commit()
    return jsonify({'success': True})


#  Students 

@admin_bp.route('/admin/students')
@login_required
@admin_required
def manage_students():
    return render_template('admin/manage_students.html')


@admin_bp.route('/api/admin/students', methods=['GET', 'POST'])
@login_required
@admin_api_required
def api_students():
    if request.method == 'POST':
        is_form = request.content_type and 'multipart/form-data' in request.content_type
        data        = request.form if is_form else (request.get_json() or {})
        name        = (data.get('name') or '').strip()
        email       = (data.get('email') or '').strip()
        phone       = (data.get('phone') or '').strip()
        classid     = data.get('classid') or None
        class_name  = (data.get('class_name') or '').strip()
        section     = (data.get('section') or '').strip().upper()
        address     = (data.get('address') or '').strip()
        parentname  = (data.get('parentname') or '').strip()
        parentphone = (data.get('parentphone') or '').strip()

        if not name or not email:
            return jsonify({'error': 'Name and email are required'}), 400

        if User.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already exists'}), 400

        password = generate_password()
        user = User(name=name, email=email, role='student')
        user.set_password(password)
        db.session.add(user)
        db.session.flush()

        class_obj = None
        if classid:
            try:
                classid = int(classid)
                class_obj = ClassModel.query.get(classid)
            except (ValueError, TypeError):
                class_obj = None

        if not class_obj and class_name:
            class_obj = ClassModel.query.filter_by(name=class_name).first()
            if not class_obj:
                class_obj = ClassModel(name=class_name, section=section)
                db.session.add(class_obj)
                db.session.flush()
                classid = class_obj.id

        if class_obj:
            class_name = class_obj.name
            section = class_obj.section or section

        student = Student(
            userid=user.id,
            classid=classid if class_obj else None,
            class_name=class_name,
            section=section,
            phone=phone,
            address=address,
            parentname=parentname,
            parentphone=parentphone
        )

        db.session.add(student)
        db.session.flush()

        photo_file = request.files.get('photo') if is_form else None
        if photo_file and photo_file.filename:
            path = _save_student_photo(photo_file, user.id)
            if path:
                student.photo = path

        db.session.commit()
        send_credentials_email(name, email, password)
        return jsonify({'success': True})

    result = []
    for s in Student.query.order_by(Student.id.asc()).all():
        if not s.user:
            continue
        teachers_for_student = []
        if s.classid:
            for a in TeacherAssignment.query.filter_by(classid=s.classid).all():
                tname = a.teacher.user.name if a.teacher and a.teacher.user else '-'
                sname = a.subject.name if a.subject else '-'
                teachers_for_student.append(f"{tname} ({sname})")

        # Determine display class name
        display_class = s.class_name or (s.cls.name if s.cls else '-')

        result.append({
            'id'         : s.id,
            'name'       : s.user.name,
            'email'      : s.user.email,
            'phone'      : s.phone or '',
            'class'      : display_class,
            'class_name' : s.class_name or '',
            'classid'    : s.classid,
            'section'    : s.section or '',
            'address'    : s.address or '',
            'parentname' : s.parentname or '',
            'parentphone': s.parentphone or '',
            'photo'      : s.photo or '',
            'teachers'   : ', '.join(teachers_for_student) if teachers_for_student else '-',
            'marks_count': Mark.query.filter_by(studentid=s.id).count(),
        })
    return jsonify(result)


@admin_bp.route('/api/admin/students/<int:sid>', methods=['PUT', 'DELETE'])
@login_required
@admin_api_required
def api_student_detail(sid):
    student = Student.query.get(sid)
    if not student:
        return jsonify({'error': 'Student not found'}), 404

    if request.method == 'DELETE':
        user = User.query.get(student.userid)
        if user:
            db.session.delete(user)
        else:
            db.session.delete(student)
        db.session.commit()
        return jsonify({'success': True})

    is_form = request.content_type and 'multipart/form-data' in request.content_type
    data = request.form if is_form else (request.get_json() or {})
    user = User.query.get(student.userid)
    if user:
        user.name  = (data.get('name') or user.name).strip()
        user.email = (data.get('email') or user.email).strip()

    student.phone = (data.get('phone') or student.phone or '').strip()

    raw_classid  = data.get('classid')
    class_name   = (data.get('class_name') or student.class_name or '').strip()
    section      = (data.get('section') or student.section or '').strip().upper()
    classid      = None
    class_obj    = None

    if raw_classid:
        try:
            classid = int(raw_classid)
            class_obj = ClassModel.query.get(classid)
        except (ValueError, TypeError):
            class_obj = None

    if not class_obj and class_name:
        class_obj = ClassModel.query.filter_by(name=class_name).first()
        if not class_obj:
            class_obj = ClassModel(name=class_name, section=section)
            db.session.add(class_obj)
            db.session.flush()

    if class_obj:
        student.classid    = class_obj.id
        student.class_name = class_obj.name
        student.section    = class_obj.section or section
    else:
        student.classid    = None
        student.class_name = class_name
        student.section    = section

    student.address     = (data.get('address') or student.address or '').strip()
    student.parentname  = (data.get('parentname') or student.parentname or '').strip()
    student.parentphone = (data.get('parentphone') or student.parentphone or '').strip()

    photo_file = request.files.get('photo') if is_form else None
    if photo_file and photo_file.filename:
        path = _save_student_photo(photo_file, student.userid)
        if path:
            student.photo = path

    db.session.commit()
    return jsonify({'success': True})


#  Classes 

@admin_bp.route('/admin/classes')
@login_required
@admin_required
def manage_classes():
    return render_template('admin/manage_classes.html')


@admin_bp.route('/api/admin/classes', methods=['GET', 'POST'])
@login_required
@admin_api_required
def api_classes():
    if request.method == 'POST':
        data    = request.get_json() or {}
        name    = data.get('name', '').strip()
        section = data.get('section', '').strip()

        if not name:
            return jsonify({'error': 'Class name is required'}), 400

        if ClassModel.query.filter_by(name=name).first():
            return jsonify({'error': 'Class already exists'}), 400

        db.session.add(ClassModel(name=name, section=section))
        db.session.commit()
        return jsonify({'success': True})

    result = []
    for c in ClassModel.query.all():
        student_count = Student.query.filter_by(classid=c.id).count()
        teacher_count = len(set(
            a.teacherid for a in TeacherAssignment.query.filter_by(classid=c.id).all()
        ))
        result.append({
            'id'           : c.id,
            'name'         : c.name,
            'section'      : c.section or '',
            'student_count': student_count,
            'teacher_count': teacher_count,
        })
    return jsonify(result)


@admin_bp.route('/api/admin/classes/<int:cid>', methods=['PUT', 'DELETE'])
@login_required
@admin_api_required
def api_class_detail(cid):
    cls = ClassModel.query.get(cid)
    if not cls:
        return jsonify({'error': 'Class not found'}), 404

    if request.method == 'DELETE':
        db.session.delete(cls)
        db.session.commit()
        return jsonify({'success': True})

    data = request.get_json() or {}
    cls.name    = data.get('name', cls.name).strip()
    cls.section = data.get('section', cls.section or '').strip()
    db.session.commit()
    return jsonify({'success': True})


#  Subjects 

@admin_bp.route('/admin/subjects')
@login_required
@admin_required
def manage_subjects():
    return render_template('admin/manage_subjects.html')


@admin_bp.route('/api/admin/subjects', methods=['GET', 'POST'])
@login_required
@admin_api_required
def api_subjects():
    if request.method == 'POST':
        data    = request.get_json() or {}
        name    = data.get('name', '').strip()
        code    = data.get('code', '').strip()
        classid = data.get('classid')

        if not name or not code:
            return jsonify({'error': 'Subject name and code are required'}), 400

        if Subject.query.filter_by(code=code).first():
            return jsonify({'error': 'Subject code already exists'}), 400

        db.session.add(Subject(name=name, code=code, classid=classid))
        db.session.commit()
        return jsonify({'success': True})

    result = []
    for s in Subject.query.all():
        cls = ClassModel.query.get(s.classid) if s.classid else None
        result.append({
            'id'     : s.id,
            'name'   : s.name,
            'code'   : s.code,
            'class'  : cls.name if cls else '-',
            'classid': s.classid,
        })
    return jsonify(result)


@admin_bp.route('/api/admin/subjects/<int:sid>', methods=['PUT', 'DELETE'])
@login_required
@admin_api_required
def api_subject_detail(sid):
    subject = Subject.query.get(sid)
    if not subject:
        return jsonify({'error': 'Subject not found'}), 404

    if request.method == 'DELETE':
        db.session.delete(subject)
        db.session.commit()
        return jsonify({'success': True})

    data = request.get_json() or {}
    subject.name    = data.get('name', subject.name).strip()
    subject.code    = data.get('code', subject.code).strip()
    subject.classid = data.get('classid', subject.classid)
    db.session.commit()
    return jsonify({'success': True})


#Teacher Assignments

@admin_bp.route('/admin/assignments')
@login_required
@admin_required
def teacher_assignments():
    return render_template('admin/teacher_assignments.html')


@admin_bp.route('/api/admin/assignments', methods=['GET', 'POST'])
@login_required
@admin_api_required
def api_assignments():
    if request.method == 'POST':
        data      = request.get_json() or {}
        teacherid = data.get('teacherid')
        subjectid = data.get('subjectid')
        classid   = data.get('classid')

        if not teacherid or not subjectid or not classid:
            return jsonify({'error': 'Teacher, subject and class are required'}), 400

        if TeacherAssignment.query.filter_by(
            teacherid=teacherid, subjectid=subjectid, classid=classid
        ).first():
            return jsonify({'error': 'This assignment already exists'}), 400

        db.session.add(TeacherAssignment(teacherid=teacherid, subjectid=subjectid, classid=classid))
        db.session.commit()
        return jsonify({'success': True})

    result = []
    for a in TeacherAssignment.query.all():
        result.append({
            'id'           : a.id,
            'teacher'      : a.teacher.user.name if a.teacher and a.teacher.user else '-',
            'subject'      : a.subject.name if a.subject else '-',
            'class'        : a.cls.name if a.cls else '-',
            'student_count': Student.query.filter_by(classid=a.classid).count(),
        })
    return jsonify(result)


@admin_bp.route('/api/admin/assignments/<int:aid>', methods=['DELETE'])
@login_required
@admin_api_required
def api_assignment_delete(aid):
    assignment = TeacherAssignment.query.get(aid)
    if not assignment:
        return jsonify({'error': 'Assignment not found'}), 404

    db.session.delete(assignment)
    db.session.commit()
    return jsonify({'success': True})


#  Relationships 

@admin_bp.route('/admin/relationships')
@login_required
@admin_required
def relationships():
    return render_template('admin/relationships.html')


@admin_bp.route('/api/admin/relationships')
@login_required
@admin_api_required
def api_relationships():
    result = []
    for teacher in Teacher.query.all():
        teacher_data = {
            'teacher_id'  : teacher.id,
            'teacher_name': teacher.user.name,
            'email'       : teacher.user.email,
            'assignments' : [],
        }
        for a in teacher.assignments:
            student_list = []
            for s in Student.query.filter_by(classid=a.classid).all():
                mark = Mark.query.filter_by(
                    studentid=s.id, subjectid=a.subjectid, teacherid=teacher.id
                ).first()
                student_list.append({
                    'student_id'  : s.id,
                    'student_name': s.user.name,
                    'marks'       : mark.marks if mark else None,
                    'max_marks'   : mark.max_marks if mark else None,
                    'exam_type'   : mark.exam_type if mark else None,
                })
            teacher_data['assignments'].append({
                'assignment_id': a.id,
                'subject'      : a.subject.name if a.subject else '-',
                'class'        : a.cls.name if a.cls else '-',
                'classid'      : a.classid,
                'students'     : student_list,
            })
        result.append(teacher_data)
    return jsonify(result)


#  shared dropdown APIs (used by JS across all pages) 

@admin_bp.route('/api/classes')
@login_required
def api_classes_list():
    return jsonify([{'id': c.id, 'name': c.name, 'section': c.section or ''} for c in ClassModel.query.all()])


@admin_bp.route('/api/teachers')
@login_required
def api_teachers_list():
    return jsonify([{'id': t.id, 'name': t.user.name} for t in Teacher.query.all()])


@admin_bp.route('/api/subjects')
@login_required
def api_subjects_list():
    return jsonify([{'id': s.id, 'name': s.name, 'code': s.code} for s in Subject.query.all()])


# Feedback (admin view)

@admin_bp.route('/admin/feedback')
@login_required
@admin_required
def manage_feedback():
    return render_template('admin/manage_feedback.html')


@admin_bp.route('/api/admin/feedback', methods=['GET'])
@login_required
@admin_api_required
def api_feedback_list():
    result = []
    for fb in Feedback.query.order_by(Feedback.id.asc()).all():
        result.append({
            'id'        : fb.id,
            'name'      : fb.name,
            'email'     : fb.email,
            'phone'     : fb.phone or '',
            'subject'   : fb.subject or '',
            'message'   : fb.message,
            'created_at': fb.created_at.isoformat() if fb.created_at else None,
        })
    return jsonify(result)


@admin_bp.route('/api/admin/feedback/<int:fid>', methods=['DELETE'])
@login_required
@admin_api_required
def api_feedback_delete(fid):
    fb = Feedback.query.get(fid)
    if not fb:
        return jsonify({'error': 'Feedback not found'}), 404
    db.session.delete(fb)
    db.session.commit()
    return jsonify({'success': True})
