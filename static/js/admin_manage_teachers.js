var teacherModal     = null;
var viewTeacherModal = null;
var deleteModal      = null;
var deleteTargetId   = null;
var allTeachers      = [];
var filteredTeachers = [];

var currentPage = 1;
var pageSize    = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 10;

// Load teachers
async function loadTeachers() {
    var data         = await apiCall('/api/admin/teachers', 'GET');
    // Sort ascending by id to keep numbering stable
    allTeachers      = Array.isArray(data) ? data.sort(function(a,b){ return a.id - b.id; }) : [];
    filteredTeachers = allTeachers.slice();
    currentPage      = 1;
    renderTable();
}

function applySearch() {
    var q = document.getElementById('searchTeacher').value.toLowerCase();
    filteredTeachers = allTeachers.filter(function (t) {
        return (t.name + ' ' + t.email).toLowerCase().indexOf(q) !== -1;
    });
    currentPage = 1;
    renderTable();
}

document.getElementById('searchTeacher').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') applySearch();
});

function renderTable() {
    var tbody      = document.getElementById('teachersBody');
    var totalPages = Math.max(1, Math.ceil(filteredTeachers.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    var start    = (currentPage - 1) * pageSize;
    var pageData = filteredTeachers.slice(start, start + pageSize);

    tbody.innerHTML = '';

    if (pageData.length === 0) {
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.colSpan = 9; td.className = 'text-center text-muted py-4';
        td.textContent = 'No teachers found.';
        tr.appendChild(td); tbody.appendChild(tr);
        renderPagination('teachersPagination', currentPage, totalPages, filteredTeachers.length, function (p) { currentPage = p; renderTable(); });
        return;
    }

    pageData.forEach(function (t, i) {
        var tr = document.createElement('tr');

        // Serial number — stable ascending based on sorted position in filteredTeachers
        var tdIdx = document.createElement('td');
        tdIdx.textContent = start + i + 1;
        tr.appendChild(tdIdx);

        var cells = [
            t.name, t.email, t.phone || '-',
            t.qualification || '-',
            t.experience !== undefined ? t.experience + ' yrs' : '-',
            t.class_count || 0,
            t.student_count || 0
        ];
        cells.forEach(function (val) {
            var td = document.createElement('td');
            td.textContent = val;
            tr.appendChild(td);
        });

        var actionTd = document.createElement('td');
        actionTd.className = 'action-cell';

        var viewBtn = document.createElement('button');
        viewBtn.className   = 'btn-view';
        viewBtn.textContent = 'V';
        viewBtn.title       = 'View';
        viewBtn.addEventListener('click', function () { openViewTeacherModal(t.id); });

        var editBtn = document.createElement('button');
        editBtn.className   = 'btn-edit';
        editBtn.textContent = 'E';
        editBtn.title       = 'Edit';
        editBtn.addEventListener('click', function () { openEditModal(t.id); });

        var delBtn = document.createElement('button');
        delBtn.className   = 'btn-del';
        delBtn.textContent = 'D';
        delBtn.title       = 'Delete';
        delBtn.addEventListener('click', function () { openDeleteModal(t.id); });

        actionTd.appendChild(viewBtn);
        actionTd.appendChild(editBtn);
        actionTd.appendChild(delBtn);
        tr.appendChild(actionTd);
        tbody.appendChild(tr);
    });

    renderPagination('teachersPagination', currentPage, totalPages, filteredTeachers.length, function (p) { currentPage = p; renderTable(); });
}

function openViewTeacherModal(id) {
    var t = allTeachers.find(function (x) { return x.id === id; });
    if (!t) return;

    document.getElementById('viewTeacherName').textContent          = t.name || '-';
    document.getElementById('viewTeacherEmail').textContent         = t.email || '-';
    document.getElementById('viewTeacherPhone').textContent         = t.phone || '-';
    document.getElementById('viewTeacherQualification').textContent = t.qualification || '-';
    document.getElementById('viewTeacherExperience').textContent    = t.experience !== undefined ? t.experience + ' yrs' : '-';
    document.getElementById('viewTeacherClasses').textContent       = t.class_count || 0;
    document.getElementById('viewTeacherStudents').textContent      = t.student_count || 0;
    document.getElementById('viewTeacherAddress').textContent       = t.address || '-';

    viewTeacherModal.show();
}

function openAddModal() {
    document.getElementById('teacherModalTitle').textContent = 'Add Teacher';
    ['teacherId', 'teacherName', 'teacherEmail', 'teacherPhone',
     'teacherQualification', 'teacherExperience', 'teacherAddress'].forEach(function (id) {
        document.getElementById(id).value = '';
    });
    clearMessage('teacherFormMsg');
    teacherModal.show();
}

function openEditModal(id) {
    var t = allTeachers.find(function (x) { return x.id === id; });
    if (!t) return;

    document.getElementById('teacherModalTitle').textContent = 'Edit Teacher';
    document.getElementById('teacherId').value            = t.id;
    document.getElementById('teacherName').value          = t.name;
    document.getElementById('teacherEmail').value         = t.email;
    document.getElementById('teacherPhone').value         = t.phone || '';
    document.getElementById('teacherQualification').value = t.qualification || '';
    document.getElementById('teacherExperience').value    = t.experience || 0;
    document.getElementById('teacherAddress').value       = t.address || '';
    clearMessage('teacherFormMsg');
    teacherModal.show();
}

async function onSaveTeacher(e) {
    e.preventDefault();

    var id            = document.getElementById('teacherId').value;
    var name          = document.getElementById('teacherName').value.trim();
    var email         = document.getElementById('teacherEmail').value.trim();
    var phone         = digitsOnly(document.getElementById('teacherPhone').value);
    var qualification = document.getElementById('teacherQualification').value.trim();
    var experience    = parseInt(document.getElementById('teacherExperience').value) || 0;
    var address       = document.getElementById('teacherAddress').value.trim();

    clearMessage('teacherFormMsg');

    if (!name)                { showMessage('teacherFormMsg', 'Name is required.', 'warning');               return; }
    if (!isValidEmail(email)) { showMessage('teacherFormMsg', 'Please enter a valid email.', 'warning');     return; }
    if (phone.length < 10)    { showMessage('teacherFormMsg', 'Phone must be at least 10 digits.', 'warning'); return; }

    var payload = { name, email, phone, qualification, experience, address };
    var result  = id
        ? await apiCall('/api/admin/teachers/' + id, 'PUT', payload)
        : await apiCall('/api/admin/teachers', 'POST', payload);

    if (result && result.success) {
        teacherModal.hide();
        showMessage('message', id ? 'Teacher updated.' : 'Teacher added. Credentials emailed.', 'success');
        await loadTeachers();
    } else {
        showMessage('teacherFormMsg', (result && result.error) || 'Something went wrong.', 'danger');
    }
}

function openDeleteModal(id) {
    deleteTargetId = id;
    deleteModal.show();
}

async function onConfirmDelete(e) {
    e.preventDefault();
    var result = await apiCall('/api/admin/teachers/' + deleteTargetId, 'DELETE');
    if (result && result.success) {
        deleteModal.hide();
        showMessage('message', 'Teacher deleted.', 'success');
        await loadTeachers();
    } else {
        showMessage('message', (result && result.error) || 'Delete failed.', 'danger');
    }
}

document.getElementById('teacherPhone').addEventListener('input', function () {
    this.value = digitsOnly(this.value);
});

document.addEventListener('DOMContentLoaded', async function () {
    teacherModal     = new bootstrap.Modal(document.getElementById('teacherModal'));
    viewTeacherModal = new bootstrap.Modal(document.getElementById('viewTeacherModal'));
    deleteModal      = new bootstrap.Modal(document.getElementById('deleteModal'));

    document.getElementById('addTeacherBtn').addEventListener('click',    openAddModal);
    document.getElementById('saveTeacherBtn').addEventListener('click',   onSaveTeacher);
    document.getElementById('confirmDeleteBtn').addEventListener('click', onConfirmDelete);
    document.getElementById('searchTeacherBtn').addEventListener('click', applySearch);
    document.getElementById('clearTeacherBtn').addEventListener('click', function () {
        document.getElementById('searchTeacher').value = '';
        filteredTeachers = allTeachers.slice();
        currentPage = 1;
        renderTable();
    });

    await loadTeachers();
});
