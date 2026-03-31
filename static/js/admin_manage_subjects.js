var subjectModal     = null;
var viewSubjectModal = null;
var deleteModal      = null;
var deleteTargetId   = null;
var allSubjects      = [];
var filteredSubjects = [];

var currentPage = 1;
var pageSize    = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 3;

// Load subjects

async function loadSubjects() {
    var data         = await apiCall('/api/admin/subjects', 'GET');
    allSubjects      = Array.isArray(data) ? data : [];
    allSubjects.sort(function(a,b){ return a.id - b.id; });
    filteredSubjects = allSubjects.slice();
    currentPage      = 1;
    renderTable();
}

// Filter (search) - triggered by button or Enter key

function applySearch() {
    var q = document.getElementById('searchSubject').value.toLowerCase();
    filteredSubjects = allSubjects.filter(function (s) {
        return (s.name + ' ' + s.code + ' ' + (s.class || '')).toLowerCase().indexOf(q) !== -1;
    });
    currentPage = 1;
    renderTable();
}

function clearSearch() {
    document.getElementById('searchSubject').value = '';
    filteredSubjects = allSubjects.slice();
    currentPage = 1;
    renderTable();
}

document.getElementById('searchSubject').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') applySearch();
});

// Render table + pagination

function renderTable() {
    var tbody      = document.getElementById('subjectsBody');
    var totalPages = Math.max(1, Math.ceil(filteredSubjects.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    var start    = (currentPage - 1) * pageSize;
    var pageData = filteredSubjects.slice(start, start + pageSize);

    tbody.innerHTML = '';

    if (pageData.length === 0) {
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.colSpan     = 5;
        td.className   = 'text-center text-muted py-4';
        td.textContent = 'No subjects found.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        renderPagination('subjectsPagination', currentPage, totalPages, filteredSubjects.length, function (p) { currentPage = p; renderTable(); });
        return;
    }

    pageData.forEach(function (s, i) {
        var tr = document.createElement('tr');

        var tdIdx = document.createElement('td');
        tdIdx.textContent = start + i + 1;
        tr.appendChild(tdIdx);

        [s.name, s.code, s.class || '-'].forEach(function (val) {
            var td = document.createElement('td');
            td.textContent = val;
            tr.appendChild(td);
        });

        var actionTd = document.createElement('td');

        var viewBtn = document.createElement('button');
        viewBtn.className   = 'btn-view me-2';
        viewBtn.textContent = 'V';
        viewBtn.title       = 'View';
        viewBtn.addEventListener('click', function () { openViewSubjectModal(s.id); });

        var editBtn = document.createElement('button');
        editBtn.className   = 'btn-edit me-2';
        editBtn.textContent = 'E';
        editBtn.title       = 'Edit';
        editBtn.addEventListener('click', function () { openEditModal(s.id); });

        var delBtn = document.createElement('button');
        delBtn.className   = 'btn-del';
        delBtn.textContent = 'D';
        delBtn.title       = 'Delete';
        delBtn.addEventListener('click', function () { openDeleteModal(s.id); });

        actionTd.appendChild(viewBtn);
        actionTd.appendChild(editBtn);
        actionTd.appendChild(delBtn);
        tr.appendChild(actionTd);
        tbody.appendChild(tr);
    });

    renderPagination('subjectsPagination', currentPage, totalPages, filteredSubjects.length, function (p) { currentPage = p; renderTable(); });
}

// Class dropdown

async function loadClassDropdown() {
    var classes = await apiCall('/api/classes', 'GET');
    var sel = document.getElementById('subjectClass');
    sel.innerHTML = '<option value="">No specific class</option>';
    (Array.isArray(classes) ? classes : []).forEach(function (c) {
        var opt = document.createElement('option');
        opt.value = c.id;
        opt.text  = c.name;
        sel.appendChild(opt);
    });
}

function openViewSubjectModal(id) {
    var s = allSubjects.find(function (x) { return x.id === id; });
    if (!s) return;
    document.getElementById('viewSubjectName').textContent  = s.name || '-';
    document.getElementById('viewSubjectCode').textContent  = s.code || '-';
    document.getElementById('viewSubjectClass').textContent = s.class || '-';
    viewSubjectModal.show();
}

function openAddModal() {
    document.getElementById('subjectModalTitle').textContent = 'Add Subject';
    ['subjectId', 'subjectName', 'subjectCode'].forEach(function (id) {
        document.getElementById(id).value = '';
    });
    document.getElementById('subjectClass').value = '';
    clearMessage('subjectFormMsg');
    subjectModal.show();
}

function openEditModal(id) {
    var s = allSubjects.find(function (x) { return x.id === id; });
    if (!s) return;
    document.getElementById('subjectModalTitle').textContent = 'Edit Subject';
    document.getElementById('subjectId').value    = s.id;
    document.getElementById('subjectName').value  = s.name;
    document.getElementById('subjectCode').value  = s.code;
    document.getElementById('subjectClass').value = s.classid || '';
    clearMessage('subjectFormMsg');
    subjectModal.show();
}

async function onSaveSubject(e) {
    e.preventDefault();
    var id      = document.getElementById('subjectId').value;
    var name    = document.getElementById('subjectName').value.trim();
    var code    = document.getElementById('subjectCode').value.trim();
    var classid = document.getElementById('subjectClass').value || null;

    clearMessage('subjectFormMsg');
    if (!name) { showMessage('subjectFormMsg', 'Subject name is required.', 'warning'); return; }
    if (!code) { showMessage('subjectFormMsg', 'Subject code is required.', 'warning'); return; }

    var payload = { name: name, code: code, classid: classid ? parseInt(classid) : null };

    var result = id
        ? await apiCall('/api/admin/subjects/' + id, 'PUT', payload)
        : await apiCall('/api/admin/subjects', 'POST', payload);

    if (result && result.success) {
        subjectModal.hide();
        showMessage('message', id ? 'Subject updated.' : 'Subject added.', 'success');
        await loadSubjects();
    } else {
        showMessage('subjectFormMsg', (result && result.error) || 'Something went wrong.', 'danger');
    }
}

function openDeleteModal(id) { deleteTargetId = id; deleteModal.show(); }

async function onConfirmDelete(e) {
    e.preventDefault();
    var result = await apiCall('/api/admin/subjects/' + deleteTargetId, 'DELETE');
    if (result && result.success) {
        deleteModal.hide();
        showMessage('message', 'Subject deleted.', 'success');
        await loadSubjects();
    } else {
        showMessage('message', (result && result.error) || 'Delete failed.', 'danger');
    }
}

document.addEventListener('DOMContentLoaded', async function () {
    subjectModal     = new bootstrap.Modal(document.getElementById('subjectModal'));
    viewSubjectModal = new bootstrap.Modal(document.getElementById('viewSubjectModal'));
    deleteModal      = new bootstrap.Modal(document.getElementById('deleteModal'));

    // Page size selector

    document.getElementById('addSubjectBtn').addEventListener('click',    openAddModal);
    document.getElementById('saveSubjectBtn').addEventListener('click',   onSaveSubject);
    document.getElementById('confirmDeleteBtn').addEventListener('click', onConfirmDelete);
    document.getElementById('searchSubjectBtn').addEventListener('click', applySearch);
    document.getElementById('clearSubjectBtn').addEventListener('click',  clearSearch);

    await loadClassDropdown();
    await loadSubjects();
});
