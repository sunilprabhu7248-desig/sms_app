// teacher_marks_entry.js  — Marks Entry page
// Edit existing marks shows a card modal (not alert)

var allMarks      = [];
var filteredMarks = [];
var editMarkId    = null;   // id of mark being edited (null = new)
var editMarkModal = null;

var currentPage = 1;
var pageSize    = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 10;

// ── Dropdowns ─────────────────────────────────────────────────────────────────

async function loadDropdowns() {
    var students = await apiCall('/api/teacher/students', 'GET');
    var subjects = await apiCall('/api/teacher/my-subjects', 'GET');

    var sSel   = document.getElementById('markStudent');
    var subSel = document.getElementById('markSubject');

    sSel.innerHTML   = '<option value="">Select Student</option>';
    subSel.innerHTML = '<option value="">Select Subject</option>';

    (Array.isArray(students) ? students : []).forEach(function(s) {
        var opt = document.createElement('option');
        opt.value = s.id;
        opt.text  = s.name + ' - ' + (s.class || '');
        sSel.appendChild(opt);
    });

    (Array.isArray(subjects) ? subjects : []).forEach(function(s) {
        var opt = document.createElement('option');
        opt.value = s.id;
        opt.text  = s.name + ' - ' + (s.class || '');
        subSel.appendChild(opt);
    });

    if (!Array.isArray(students) || students.length === 0) {
        showMessage('markFormMsg', 'No students found. Ask admin to assign you to a class with students.', 'warning');
    }
    if (!Array.isArray(subjects) || subjects.length === 0) {
        showMessage('markFormMsg', 'No subjects assigned. Ask admin to assign you to a subject and class first.', 'warning');
    }
}

// ── Marks table ───────────────────────────────────────────────────────────────

async function loadMarks() {
    var data      = await apiCall('/api/teacher/marks', 'GET');
    allMarks      = Array.isArray(data) ? data : [];
    filteredMarks = allMarks.slice();
    currentPage   = 1;
    renderTable();
}

function applySearch() {
    var q = document.getElementById('searchMark').value.toLowerCase();
    filteredMarks = allMarks.filter(function(m) {
        return (m.student + ' ' + m.subject + ' ' + (m.class || '') + ' ' + (m.exam_type || '')).toLowerCase().indexOf(q) !== -1;
    });
    currentPage = 1;
    renderTable();
}

function clearSearch() {
    document.getElementById('searchMark').value = '';
    filteredMarks = allMarks.slice();
    currentPage = 1;
    renderTable();
}

document.getElementById('searchMark').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') applySearch();
});

function renderTable() {
    var tbody      = document.getElementById('marksBody');
    var totalPages = Math.max(1, Math.ceil(filteredMarks.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    var start    = (currentPage - 1) * pageSize;
    var pageData = filteredMarks.slice(start, start + pageSize);

    tbody.innerHTML = '';

    if (!pageData.length) {
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.colSpan = 8; td.className = 'text-center text-muted py-4';
        td.textContent = 'No marks entered yet.';
        tr.appendChild(td); tbody.appendChild(tr);
        renderMarksPagination(totalPages);
        return;
    }

    pageData.forEach(function(m, i) {
        var pct = m.max_marks ? ((m.marks / m.max_marks) * 100).toFixed(1) : 0;
        var pc  = pct >= 75 ? 'pct-good' : pct >= 50 ? 'pct-ok' : 'pct-poor';
        var tr  = document.createElement('tr');

        var cells = [start + i + 1, m.student, m.class || '-', m.subject, m.marks, m.max_marks, m.exam_type || '-'];
        cells.forEach(function(val) {
            var td = document.createElement('td');
            td.textContent = val;
            tr.appendChild(td);
        });

        // Action cell
        var actionTd = document.createElement('td');
        actionTd.className = 'action-cell';
        var editBtn = document.createElement('button');
        editBtn.className   = 'btn-edit btn-sm';
        editBtn.textContent = 'E';
        editBtn.title       = 'Edit this mark';
        editBtn.addEventListener('click', (function(mark){ return function(){ openEditMarkModal(mark); }; })(m));
        actionTd.appendChild(editBtn);
        tr.appendChild(actionTd);

        tbody.appendChild(tr);
    });

    renderMarksPagination(totalPages);
}

function renderMarksPagination(totalPages) {
    renderPagination('marksPagination', currentPage, totalPages, filteredMarks.length, function(p) {
        currentPage = p; renderTable();
    });
}

// ── Edit mark modal ───────────────────────────────────────────────────────────

function openEditMarkModal(m) {
    editMarkId = m.id;

    document.getElementById('editMarkStudent').textContent  = m.student || '-';
    document.getElementById('editMarkSubject').textContent  = m.subject || '-';
    document.getElementById('editMarkExamType').value       = m.exam_type || '';
    document.getElementById('editMarkValue').value          = m.marks != null ? m.marks : '';
    document.getElementById('editMarkMax').value            = m.max_marks != null ? m.max_marks : 100;
    clearMessage('editMarkMsg');

    editMarkModal.show();
}

async function onSaveEditMark() {
    var exam_type = document.getElementById('editMarkExamType').value.trim();
    var marks     = parseFloat(document.getElementById('editMarkValue').value);
    var max_marks = parseFloat(document.getElementById('editMarkMax').value) || 100;

    clearMessage('editMarkMsg');
    if (isNaN(marks) || marks < 0)  { showMessage('editMarkMsg', 'Please enter valid marks.', 'warning'); return; }
    if (marks > max_marks)           { showMessage('editMarkMsg', 'Marks cannot exceed max marks (' + max_marks + ').', 'warning'); return; }

    var btn = document.getElementById('saveEditMarkBtn');
    btn.disabled = true; btn.textContent = 'Saving…';

    // Use PUT to update the specific mark by id
    var result = await apiCall('/api/teacher/marks/' + editMarkId, 'PUT', {
        marks    : marks,
        max_marks: max_marks,
        exam_type: exam_type
    });

    btn.disabled = false; btn.textContent = 'Save';

    if (result && result.success) {
        editMarkModal.hide();
        showMessage('markFormMsg', 'Mark updated successfully.', 'success');
        await loadMarks();
    } else {
        showMessage('editMarkMsg', (result && result.error) || 'Failed to update mark.', 'danger');
    }
}

// ── Save new mark ─────────────────────────────────────────────────────────────

async function onSaveMark(e) {
    e.preventDefault();

    var studentid = document.getElementById('markStudent').value;
    var subjectid = document.getElementById('markSubject').value;
    var marks     = document.getElementById('markValue').value;
    var maxMarks  = document.getElementById('markMax').value || 100;
    var examType  = document.getElementById('markExamType').value;

    clearMessage('markFormMsg');

    if (!studentid) { showMessage('markFormMsg', 'Please select a student.', 'warning'); return; }
    if (!subjectid) { showMessage('markFormMsg', 'Please select a subject.', 'warning'); return; }
    if (marks === '' || parseFloat(marks) < 0) { showMessage('markFormMsg', 'Please enter valid marks.', 'warning'); return; }
    if (parseFloat(marks) > parseFloat(maxMarks)) {
        showMessage('markFormMsg', 'Marks cannot exceed max marks (' + maxMarks + ').', 'warning');
        return;
    }

    var result = await apiCall('/api/teacher/marks', 'POST', {
        studentid: parseInt(studentid),
        subjectid: parseInt(subjectid),
        marks    : parseFloat(marks),
        max_marks: parseFloat(maxMarks),
        exam_type: examType
    });

    if (result && result.success) {
        showMessage('markFormMsg', 'Marks saved successfully.', 'success');
        document.getElementById('markStudent').value = '';
        document.getElementById('markSubject').value = '';
        document.getElementById('markValue').value   = '';
        document.getElementById('markMax').value     = 100;
        await loadMarks();
    } else {
        showMessage('markFormMsg', (result && result.error) || 'Something went wrong.', 'danger');
    }
}

// ── Init ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async function() {
    editMarkModal = new bootstrap.Modal(document.getElementById('editMarkModal'));

    document.getElementById('saveMarkBtn').addEventListener('click',    onSaveMark);
    document.getElementById('saveEditMarkBtn').addEventListener('click', onSaveEditMark);
    document.getElementById('searchMarkBtn').addEventListener('click',  applySearch);
    document.getElementById('clearMarkBtn').addEventListener('click',   clearSearch);

    await loadDropdowns();
    await loadMarks();
});
