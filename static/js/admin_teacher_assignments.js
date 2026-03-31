var assignmentModal = null;
var deleteModal     = null;
var deleteTargetId  = null;
var allAssignments  = [];
var filteredAssignments = [];

var currentPage = 1;
var pageSize    = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 3;

// Load assignments

async function loadAssignments() {
    var data            = await apiCall('/api/admin/assignments', 'GET');
    allAssignments      = Array.isArray(data) ? data : [];
    allAssignments.sort(function(a,b){ return a.id - b.id; });
    filteredAssignments = allAssignments.slice();
    currentPage         = 1;
    renderTable();
}

// Filter (search) - triggered by button or Enter key

function applySearch() {
    var q = document.getElementById('searchAssignment').value.toLowerCase();
    filteredAssignments = allAssignments.filter(function (a) {
        return (a.teacher + ' ' + a.subject + ' ' + a.class).toLowerCase().indexOf(q) !== -1;
    });
    currentPage = 1;
    renderTable();
}

function clearSearch() {
    document.getElementById('searchAssignment').value = '';
    filteredAssignments = allAssignments.slice();
    currentPage = 1;
    renderTable();
}

document.getElementById('searchAssignment').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') applySearch();
});

// Render table + pagination

function renderTable() {
    var tbody      = document.getElementById('assignmentsBody');
    var totalPages = Math.max(1, Math.ceil(filteredAssignments.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    var start    = (currentPage - 1) * pageSize;
    var pageData = filteredAssignments.slice(start, start + pageSize);

    tbody.innerHTML = '';

    if (pageData.length === 0) {
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.colSpan     = 6;
        td.className   = 'text-center text-muted py-4';
        td.textContent = 'No assignments found. Assign a teacher to a subject and class to begin.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        renderPagination('assignmentsPagination', currentPage, totalPages, filteredAssignments.length, function (p) { currentPage = p; renderTable(); });
        return;
    }

    pageData.forEach(function (a, i) {
        var tr = document.createElement('tr');

        var tdIdx = document.createElement('td');
        tdIdx.textContent = start + i + 1;
        tr.appendChild(tdIdx);

        [a.teacher, a.subject, a.class, a.student_count || 0].forEach(function (val) {
            var td = document.createElement('td');
            td.textContent = val;
            tr.appendChild(td);
        });

        var actionTd = document.createElement('td');
        var delBtn   = document.createElement('button');
        delBtn.className   = 'btn-del';
        delBtn.textContent = 'D';
        delBtn.title       = 'Remove';
        delBtn.addEventListener('click', function () { openDeleteModal(a.id); });
        actionTd.appendChild(delBtn);
        tr.appendChild(actionTd);
        tbody.appendChild(tr);
    });

    renderPagination('assignmentsPagination', currentPage, totalPages, filteredAssignments.length, function (p) { currentPage = p; renderTable(); });
}

// Dropdowns

async function loadDropdowns() {
    var teachers = await apiCall('/api/teachers', 'GET');
    var subjects = await apiCall('/api/subjects', 'GET');
    var classes  = await apiCall('/api/classes',  'GET');

    var tSel = document.getElementById('assignTeacher');
    var sSel = document.getElementById('assignSubject');
    var cSel = document.getElementById('assignClass');

    tSel.innerHTML = '<option value="">Select Teacher</option>';
    sSel.innerHTML = '<option value="">Select Subject</option>';
    cSel.innerHTML = '<option value="">Select Class</option>';

    (Array.isArray(teachers) ? teachers : []).forEach(function (t) {
        var opt = document.createElement('option');
        opt.value = t.id; opt.text = t.name; tSel.appendChild(opt);
    });
    (Array.isArray(subjects) ? subjects : []).forEach(function (s) {
        var opt = document.createElement('option');
        opt.value = s.id; opt.text = s.name; sSel.appendChild(opt);
    });
    (Array.isArray(classes) ? classes : []).forEach(function (c) {
        var opt = document.createElement('option');
        opt.value = c.id; opt.text = c.name; cSel.appendChild(opt);
    });
}

function openAddModal() {
    document.getElementById('assignTeacher').value = '';
    document.getElementById('assignSubject').value = '';
    document.getElementById('assignClass').value   = '';
    clearMessage('assignFormMsg');
    assignmentModal.show();
}

async function onSaveAssignment(e) {
    e.preventDefault();
    var teacherid = document.getElementById('assignTeacher').value;
    var subjectid = document.getElementById('assignSubject').value;
    var classid   = document.getElementById('assignClass').value;

    clearMessage('assignFormMsg');
    if (!teacherid || !subjectid || !classid) {
        showMessage('assignFormMsg', 'Please select teacher, subject and class.', 'warning');
        return;
    }

    var result = await apiCall('/api/admin/assignments', 'POST', {
        teacherid: parseInt(teacherid),
        subjectid: parseInt(subjectid),
        classid  : parseInt(classid)
    });

    if (result && result.success) {
        assignmentModal.hide();
        showMessage('message', 'Teacher assigned successfully.', 'success');
        await loadAssignments();
    } else {
        showMessage('assignFormMsg', (result && result.error) || 'Something went wrong.', 'danger');
    }
}

function openDeleteModal(id) { deleteTargetId = id; deleteModal.show(); }

async function onConfirmDelete(e) {
    e.preventDefault();
    var result = await apiCall('/api/admin/assignments/' + deleteTargetId, 'DELETE');
    if (result && result.success) {
        deleteModal.hide();
        showMessage('message', 'Assignment removed.', 'success');
        await loadAssignments();
    } else {
        showMessage('message', (result && result.error) || 'Remove failed.', 'danger');
    }
}

document.addEventListener('DOMContentLoaded', async function () {
    assignmentModal = new bootstrap.Modal(document.getElementById('assignmentModal'));
    deleteModal     = new bootstrap.Modal(document.getElementById('deleteModal'));

    // Page size selector

    document.getElementById('addAssignmentBtn').addEventListener('click',    openAddModal);
    document.getElementById('saveAssignmentBtn').addEventListener('click',   onSaveAssignment);
    document.getElementById('confirmDeleteBtn').addEventListener('click',    onConfirmDelete);
    document.getElementById('searchAssignmentBtn').addEventListener('click', applySearch);
    document.getElementById('clearAssignmentBtn').addEventListener('click',  clearSearch);

    await loadDropdowns();
    await loadAssignments();
});
