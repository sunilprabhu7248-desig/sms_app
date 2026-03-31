// teacher_student_list.js  —  My Students page
// V = View modal (student info)   E = Edit Marks modal (Bootstrap modal)

var allStudents      = [];
var filteredStudents = [];
var mySubjects       = [];
var currentStudentId = null;
var viewModal        = null;
var editMarksModal   = null;

var currentPage = 1;
var pageSize    = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 10;

// ── Load ──────────────────────────────────────────────────────────────────────

async function loadStudents() {
    var data = await apiCall('/api/teacher/students-full', 'GET');
    allStudents      = Array.isArray(data) ? data.sort(function(a,b){ return a.id - b.id; }) : [];
    filteredStudents = allStudents.slice();
    currentPage      = 1;
    renderTable();
}

async function loadMySubjects() {
    var data = await apiCall('/api/teacher/my-subjects', 'GET');
    mySubjects = Array.isArray(data) ? data : [];

    var sel = document.getElementById('editMarkSubjectSel');
    sel.innerHTML = '<option value="">— Select subject —</option>';
    mySubjects.forEach(function(s) {
        var opt = document.createElement('option');
        opt.value       = s.id;
        opt.textContent = s.name + (s.class ? ' (' + s.class + ')' : '');
        sel.appendChild(opt);
    });
}

// ── Search ────────────────────────────────────────────────────────────────────

function applySearch() {
    var q = document.getElementById('searchStudent').value.toLowerCase();
    filteredStudents = allStudents.filter(function(s) {
        return (s.name + ' ' + s.email + ' ' + (s.class || '')).toLowerCase().indexOf(q) !== -1;
    });
    currentPage = 1;
    renderTable();
}

function clearSearch() {
    document.getElementById('searchStudent').value = '';
    filteredStudents = allStudents.slice();
    currentPage = 1;
    renderTable();
}

document.getElementById('searchStudent').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') applySearch();
});

// ── Render table ──────────────────────────────────────────────────────────────

function renderTable() {
    var tbody      = document.getElementById('studentsBody');
    var totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    var start    = (currentPage - 1) * pageSize;
    var pageData = filteredStudents.slice(start, start + pageSize);

    tbody.innerHTML = '';

    if (!pageData.length) {
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.colSpan     = 7;
        td.className   = 'text-center text-muted py-4';
        td.textContent = allStudents.length === 0
            ? 'No students in your assigned classes yet.'
            : 'No students match your search.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        renderPagination('studentsPagination', currentPage, totalPages, filteredStudents.length, function(p){ currentPage = p; renderTable(); });
        return;
    }

    pageData.forEach(function(s, i) {
        var pct      = s.overall_pct != null ? s.overall_pct.toFixed(1) + '%' : '-';
        var pctClass = s.overall_pct >= 75 ? 'pct-good' : s.overall_pct >= 50 ? 'pct-ok' : 'pct-poor';

        var tr = document.createElement('tr');

        var tdIdx = document.createElement('td'); tdIdx.textContent = start + i + 1;
        var tdName = document.createElement('td'); tdName.innerHTML = '<strong>' + s.name + '</strong>';
        var tdEmail = document.createElement('td'); tdEmail.textContent = s.email;
        var tdClass = document.createElement('td'); tdClass.textContent = s.class || '-';
        var tdSect  = document.createElement('td'); tdSect.textContent  = s.section || '-';
        var tdMarks = document.createElement('td');
        tdMarks.innerHTML = s.marks_count
            ? '<span class="' + pctClass + '">' + pct + '</span>'
            : '<span class="text-muted small">No marks</span>';

        var actionTd = document.createElement('td');
        actionTd.className = 'action-cell';

        var viewBtn = document.createElement('button');
        viewBtn.className   = 'btn-view';
        viewBtn.textContent = 'V';
        viewBtn.title       = 'View student details';
        viewBtn.addEventListener('click', (function(student){ return function(){ openViewModal(student); }; })(s));

        var editBtn = document.createElement('button');
        editBtn.className   = 'btn-edit';
        editBtn.textContent = 'E';
        editBtn.title       = 'Edit marks';
        editBtn.addEventListener('click', (function(student){ return function(){ openEditMarksModal(student); }; })(s));

        actionTd.appendChild(viewBtn);
        actionTd.appendChild(editBtn);

        tr.appendChild(tdIdx); tr.appendChild(tdName); tr.appendChild(tdEmail);
        tr.appendChild(tdClass); tr.appendChild(tdSect); tr.appendChild(tdMarks);
        tr.appendChild(actionTd);
        tbody.appendChild(tr);
    });

    renderPagination('studentsPagination', currentPage, totalPages, filteredStudents.length, function(p){ currentPage = p; renderTable(); });
}

// ── View modal ────────────────────────────────────────────────────────────────

function openViewModal(s) {
    document.getElementById('vmName').textContent    = s.name    || '-';
    document.getElementById('vmEmail').textContent   = s.email   || '-';
    document.getElementById('vmClass').textContent   = s.class   || '-';
    document.getElementById('vmSection').textContent = s.section || '-';
    document.getElementById('vmPhone').textContent   = s.phone   || '-';
    var pct = s.overall_pct != null ? s.overall_pct.toFixed(1) + '%' : '—';
    document.getElementById('vmOverall').textContent = pct;
    viewModal.show();
}

// ── Edit Marks modal ──────────────────────────────────────────────────────────

async function openEditMarksModal(s) {
    currentStudentId = s.id;

    document.getElementById('emStudentName').textContent = s.name;
    document.getElementById('emStudentMeta').textContent = (s.class || '') + (s.section ? ' · Section ' + s.section : '');

    // Reset add-mark form
    document.getElementById('editMarkSubjectSel').value  = '';
    document.getElementById('editMarkExamType').value    = 'Midterm';
    document.getElementById('editMarkValue').value       = '';
    document.getElementById('editMarkMax').value         = '100';
    clearMessage('editMarkMsg');

    editMarksModal.show();
    await refreshMarksTable(s.id);
}

async function refreshMarksTable(sid) {
    var tbody = document.getElementById('emMarksBody');
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Loading…</td></tr>';

    var data  = await apiCall('/api/teacher/student-marks/' + sid, 'GET');
    var marks = Array.isArray(data) ? data : [];

    // Update overall stats
    var total = 0, outOf = 0;
    marks.forEach(function(m){ total += parseFloat(m.marks || 0); outOf += parseFloat(m.max_marks || 100); });
    var pct = outOf > 0 ? ((total / outOf) * 100).toFixed(1) : null;
    document.getElementById('emOverall').textContent = pct ? pct + '%' : '—';
    document.getElementById('emCount').textContent   = marks.length + ' record(s)';

    // Update allStudents cache so table column refreshes on modal close
    var idx = allStudents.findIndex(function(x){ return x.id === sid; });
    if (idx >= 0) {
        allStudents[idx].marks_count  = marks.length;
        allStudents[idx].overall_pct  = pct ? parseFloat(pct) : 0;
    }

    tbody.innerHTML = '';
    if (!marks.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">No marks recorded yet.</td></tr>';
        return;
    }

    marks.forEach(function(m) {
        var p  = m.max_marks ? ((m.marks / m.max_marks) * 100).toFixed(1) : 0;
        var pc = p >= 75 ? 'pct-good' : p >= 50 ? 'pct-ok' : 'pct-poor';
        var tr = document.createElement('tr');
        tr.innerHTML =
            '<td>' + m.subject + '</td>' +
            '<td>' + (m.exam_type || '-') + '</td>' +
            '<td><strong>' + m.marks + '</strong></td>' +
            '<td>' + m.max_marks + '</td>' +
            '<td><span class="' + pc + '">' + p + '%</span></td>';
        tbody.appendChild(tr);
    });
}

async function onSaveEditMark() {
    var subjectid = document.getElementById('editMarkSubjectSel').value;
    var exam_type = document.getElementById('editMarkExamType').value;
    var marks     = parseFloat(document.getElementById('editMarkValue').value);
    var max_marks = parseFloat(document.getElementById('editMarkMax').value) || 100;

    clearMessage('editMarkMsg');
    if (!subjectid)                { showMessage('editMarkMsg', 'Please select a subject.', 'warning'); return; }
    if (isNaN(marks) || marks < 0) { showMessage('editMarkMsg', 'Please enter valid marks.', 'warning'); return; }
    if (marks > max_marks)         { showMessage('editMarkMsg', 'Marks cannot exceed max (' + max_marks + ').', 'warning'); return; }

    var btn = document.getElementById('saveEditMarkBtn');
    btn.disabled = true; btn.textContent = 'Saving…';

    var result = await apiCall('/api/teacher/marks', 'POST', {
        studentid: currentStudentId,
        subjectid: parseInt(subjectid),
        marks    : marks,
        max_marks: max_marks,
        exam_type: exam_type
    });

    btn.disabled = false; btn.textContent = 'Save';

    if (result && result.success) {
        showMessage('editMarkMsg', 'Mark saved!', 'success');
        document.getElementById('editMarkValue').value = '';
        await refreshMarksTable(currentStudentId);
    } else {
        showMessage('editMarkMsg', (result && result.error) || 'Failed to save mark.', 'danger');
    }
}

// ── Init ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async function() {
    viewModal       = new bootstrap.Modal(document.getElementById('viewStudentModal'));
    editMarksModal  = new bootstrap.Modal(document.getElementById('editMarksModal'));

    // Refresh table on marks modal close so overall % column updates
    document.getElementById('editMarksModal').addEventListener('hidden.bs.modal', function() {
        renderTable();
    });

    document.getElementById('searchStudentBtn').addEventListener('click', applySearch);
    document.getElementById('clearStudentBtn').addEventListener('click',  clearSearch);
    document.getElementById('saveEditMarkBtn').addEventListener('click',  onSaveEditMark);

    await loadMySubjects();
    await loadStudents();
});
