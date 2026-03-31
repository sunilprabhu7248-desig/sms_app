from flask import Blueprint, render_template, redirect, url_for, request, jsonify
from flask_login import login_required, current_user

from models.user       import db
from models.teacher    import Teacher
from models.student    import Student
from models.assignment import TeacherAssignment
from models.marks      import Mark

teacher_bp = Blueprint('teacher', __name__)


#  Page routes 

@teacher_bp.route('/teacher/dashboard')
@login_required
def dashboard():
    if current_user.role != 'teacher':
        return redirect(url_for('public.index'))

    teacher = Teacher.query.filter_by(userid=current_user.id).first()
    assignments = teacher.assignments if teacher else []

    best_students = []
    total_students = 0
    if teacher and assignments:
        class_ids = list(set(a.classid for a in assignments if a.classid))
        students = Student.query.filter(Student.classid.in_(class_ids)).all() if class_ids else []
        total_students = len(students)

        score_list = []
        for s in students:
            marks = Mark.query.filter_by(studentid=s.id, teacherid=teacher.id).all()
            if not marks:
                continue
            total = 0.0
            out_of = 0.0
            for m in marks:
                total += float(m.marks or 0)
                out_of += float(m.max_marks or 100)
            percent = (total / out_of) * 100 if out_of > 0 else 0.0
            score_list.append({'student': s, 'percent': percent, 'total': total, 'out_of': out_of})

        score_list.sort(key=lambda item: item['percent'], reverse=True)

        best_students = score_list[:5]

    return render_template('teacher/dashboard.html', teacher=teacher, assignments=assignments,
                           total_students=total_students, best_students=best_students)


@teacher_bp.route('/teacher/students')
@login_required
def student_list():
    if current_user.role != 'teacher':
        return redirect(url_for('public.index'))
    teacher = Teacher.query.filter_by(userid=current_user.id).first()
    return render_template('teacher/student_list.html', teacher=teacher)


@teacher_bp.route('/teacher/marks')
@login_required
def marks_entry():
    if current_user.role != 'teacher':
        return redirect(url_for('public.index'))
    teacher = Teacher.query.filter_by(userid=current_user.id).first()
    return render_template('teacher/marks_entry.html', teacher=teacher)


# API routes 

@teacher_bp.route('/api/teacher/students')
@login_required
def api_students():
    if current_user.role != 'teacher':
        return jsonify({'error': 'Unauthorized'}), 403

    teacher = Teacher.query.filter_by(userid=current_user.id).first()
    if not teacher:
        return jsonify([])

    class_ids = list(set(a.classid for a in teacher.assignments))
    seen, result = set(), []
    for cid in class_ids:
        for s in Student.query.filter_by(classid=cid).all():
            if s.id not in seen and s.user:
                seen.add(s.id)
                result.append({
                    'id'   : s.id,
                    'name' : s.user.name,
                    'email': s.user.email,
                    'class': s.cls.name if s.cls else (s.class_name or '-'),
                })
    return jsonify(result)


@teacher_bp.route('/api/teacher/my-subjects')
@login_required
def api_my_subjects():
    if current_user.role != 'teacher':
        return jsonify({'error': 'Unauthorized'}), 403

    teacher = Teacher.query.filter_by(userid=current_user.id).first()
    if not teacher:
        return jsonify([])

    seen, result = set(), []
    for a in teacher.assignments:
        if a.subjectid not in seen:
            seen.add(a.subjectid)
            result.append({
                'id'   : a.subject.id if a.subject else None,
                'name' : a.subject.name if a.subject else '-',
                'code' : a.subject.code if a.subject else '-',
                'class': a.cls.name if a.cls else '-',
            })
    return jsonify(result)


@teacher_bp.route('/api/teacher/marks', methods=['GET', 'POST'])
@login_required
def api_marks():
    if current_user.role != 'teacher':
        return jsonify({'error': 'Unauthorized'}), 403

    teacher = Teacher.query.filter_by(userid=current_user.id).first()
    if not teacher:
        return jsonify({'error': 'Teacher profile not found'}), 404

    if request.method == 'POST':
        data      = request.get_json() or {}
        studentid = data.get('studentid')
        subjectid = data.get('subjectid')
        marks_val = data.get('marks')
        max_marks = data.get('max_marks', 100)
        exam_type = (data.get('exam_type') or '').strip()

        if not studentid or not subjectid or marks_val is None:
            return jsonify({'error': 'Student, subject and marks are required'}), 400

        student = Student.query.get(studentid)
        if not student:
            return jsonify({'error': 'Student not found'}), 404

        if not TeacherAssignment.query.filter_by(
            teacherid=teacher.id, subjectid=subjectid, classid=student.classid
        ).first():
            return jsonify({'error': 'You are not assigned to teach this subject to this student'}), 403

        existing = Mark.query.filter_by(
            studentid=studentid, subjectid=subjectid,
            teacherid=teacher.id, exam_type=exam_type
        ).first()

        if existing:
            existing.marks     = marks_val
            existing.max_marks = max_marks
        else:
            db.session.add(Mark(
                studentid=studentid, subjectid=subjectid, teacherid=teacher.id,
                marks=marks_val, max_marks=max_marks, exam_type=exam_type
            ))
        db.session.commit()
        return jsonify({'success': True})

    # GET - all marks entered by this teacher
    result = []
    for m in Mark.query.filter_by(teacherid=teacher.id).all():
        result.append({
            'id'       : m.id,
            'student'  : m.student.user.name if m.student and m.student.user else '-',
            'class'    : m.student.cls.name if m.student and m.student.cls else '-',
            'subject'  : m.subject.name if m.subject else '-',
            'marks'    : m.marks,
            'max_marks': m.max_marks,
            'exam_type': m.exam_type or '',
        })
    return jsonify(result)


@teacher_bp.route('/api/teacher/marks/<int:mid>', methods=['PUT'])
@login_required
def api_mark_update(mid):
    if current_user.role != 'teacher':
        return jsonify({'error': 'Unauthorized'}), 403
    teacher = Teacher.query.filter_by(userid=current_user.id).first()
    if not teacher:
        return jsonify({'error': 'Teacher profile not found'}), 404

    mark = Mark.query.filter_by(id=mid, teacherid=teacher.id).first()
    if not mark:
        return jsonify({'error': 'Mark not found or not yours'}), 404

    data = request.get_json() or {}
    marks_val = data.get('marks')
    max_marks = data.get('max_marks', mark.max_marks)
    exam_type = data.get('exam_type', mark.exam_type or '').strip()

    if marks_val is None:
        return jsonify({'error': 'Marks value is required'}), 400

    mark.marks     = marks_val
    mark.max_marks = max_marks
    mark.exam_type = exam_type
    db.session.commit()
    return jsonify({'success': True})


@teacher_bp.route('/api/teacher/students-full')
@login_required
def api_students_full():
    if current_user.role != 'teacher':
        return jsonify({'error': 'Unauthorized'}), 403
    teacher = Teacher.query.filter_by(userid=current_user.id).first()
    if not teacher:
        return jsonify([])
    class_ids = list(set(a.classid for a in teacher.assignments if a.classid))
    seen, result = set(), []
    for cid in class_ids:
        for s in Student.query.filter_by(classid=cid).all():
            if s.id in seen or not s.user:
                continue
            seen.add(s.id)
            marks = Mark.query.filter_by(studentid=s.id, teacherid=teacher.id).all()
            total, out_of = 0.0, 0.0
            for m in marks:
                total  += float(m.marks or 0)
                out_of += float(m.max_marks or 100)
            pct = round((total / out_of) * 100, 1) if out_of > 0 else 0.0
            result.append({
                'id'         : s.id,
                'name'       : s.user.name,
                'email'      : s.user.email,
                'class'      : s.cls.name if s.cls else (s.class_name or '-'),
                'section'    : s.section or '',
                'phone'      : s.phone or '',
                'marks_count': len(marks),
                'overall_pct': pct,
            })
    return jsonify(result)


@teacher_bp.route('/api/teacher/student-marks/<int:sid>')
@login_required
def api_student_marks(sid):
    if current_user.role != 'teacher':
        return jsonify({'error': 'Unauthorized'}), 403
    teacher = Teacher.query.filter_by(userid=current_user.id).first()
    if not teacher:
        return jsonify([])
    marks = Mark.query.filter_by(studentid=sid, teacherid=teacher.id).all()
    result = []
    for m in marks:
        result.append({
            'id'       : m.id,
            'subject'  : m.subject.name if m.subject else '-',
            'exam_type': m.exam_type or '',
            'marks'    : m.marks,
            'max_marks': m.max_marks,
        })
    return jsonify(result)
