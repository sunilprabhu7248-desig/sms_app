from flask import Blueprint, render_template, redirect, url_for
from flask_login import login_required, current_user

from models.student    import Student
from models.assignment import TeacherAssignment
from models.marks      import Mark

student_bp = Blueprint('student', __name__)


@student_bp.route('/student/dashboard')
@login_required
def dashboard():
    if current_user.role != 'student':
        return redirect(url_for('public.index'))

    student = Student.query.filter_by(userid=current_user.id).first()

    marks = []
    my_teachers = []

    if student:
        marks = Mark.query.filter_by(studentid=student.id).all()
        if student.classid:
            for a in TeacherAssignment.query.filter_by(classid=student.classid).all():
                if a.teacher and a.teacher.user:
                    my_teachers.append({
                        'name'   : a.teacher.user.name,
                        'subject': a.subject.name if a.subject else '-',
                    })

    return render_template('student/dashboard.html',
                           student=student, marks=marks, my_teachers=my_teachers)
