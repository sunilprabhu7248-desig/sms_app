var classModal      = null;
var viewClassModal  = null;
var deleteModal     = null;
var deleteTargetId  = null;
var allClasses      = [];
var filteredClasses = [];

var currentPage = 1;
var pageSize    = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 3;


// Load classes

async function loadClasses() {
    var data        = await apiCall('/api/admin/classes', 'GET');
    allClasses      = Array.isArray(data) ? data : [];
    filteredClasses = allClasses.slice();
    currentPage     = 1;
    renderTable();
}


// Filter (search) - triggered by button or Enter key

function applySearch() {
    var q = document.getElementById('searchClass').value.toLowerCase();
    filteredClasses = allClasses.filter(function (c) {
        return (c.name + ' ' + (c.section || '')).toLowerCase().indexOf(q) !== -1;
    });
    currentPage = 1;
    renderTable();
}

function clearSearch() {
    document.getElementById('searchClass').value = '';
    filteredClasses = allClasses.slice();
    currentPage = 1;
    renderTable();
}

document.getElementById('searchClass').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') applySearch();
});


// Render table + pagination

function renderTable() {
    var tbody      = document.getElementById('classesBody');
    var totalPages = Math.max(1, Math.ceil(filteredClasses.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    var start    = (currentPage - 1) * pageSize;
    var pageData = filteredClasses.slice(start, start + pageSize);

    tbody.innerHTML = '';

    if (pageData.length === 0) {
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.colSpan     = 6;
        td.className   = 'text-center text-muted py-4';
        td.textContent = 'No classes found.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        renderPagination('classesPagination', currentPage, totalPages, filteredClasses.length, function (p) { currentPage = p; renderTable(); });
        return;
    }

    pageData.forEach(function (c, i) {
        var tr = document.createElement('tr');

        [start + i + 1, c.name, c.section || '-', c.student_count || 0, c.teacher_count || 0].forEach(function (val) {
            var td = document.createElement('td');
            td.textContent = val;
            tr.appendChild(td);
        });

        var actionTd = document.createElement('td');

        var viewBtn = document.createElement('button');
        viewBtn.className   = 'btn-view me-1';
        viewBtn.textContent = 'V';
        viewBtn.title       = 'View';
        viewBtn.addEventListener('click', function () { openViewModal(c.id); });

        var editBtn = document.createElement('button');
        editBtn.className   = 'btn-edit me-1';
        editBtn.textContent = 'E';
        editBtn.title       = 'Edit';
        editBtn.addEventListener('click', function () { openEditModal(c.id); });

        var delBtn = document.createElement('button');
        delBtn.className   = 'btn-del';
        delBtn.textContent = 'D';
        delBtn.title       = 'Delete';
        delBtn.addEventListener('click', function () { openDeleteModal(c.id); });

        actionTd.appendChild(viewBtn);
        actionTd.appendChild(editBtn);
        actionTd.appendChild(delBtn);
        tr.appendChild(actionTd);
        tbody.appendChild(tr);
    });

    renderPagination('classesPagination', currentPage, totalPages, filteredClasses.length, function (p) { currentPage = p; renderTable(); });
}

// View modal

function openViewModal(id) {
    var c = allClasses.find(function (x) { return x.id === id; });
    if (!c) return;

    document.getElementById('viewClassName').textContent     = c.name || '-';
    document.getElementById('viewClassSection').textContent  = c.section || '-';


    viewClassModal.show();
}


// Add modal

function openAddModal() {
    document.getElementById('classModalTitle').textContent = 'Add Class';
    ['classId', 'classInput', 'classSection'].forEach(function (id) {
        document.getElementById(id).value = '';
    });
    clearMessage('classFormMsg');
    classModal.show();
}


// Edit modal

function openEditModal(id) {
    var c = allClasses.find(function (x) { return x.id === id; });
    if (!c) return;

    document.getElementById('classModalTitle').textContent = 'Edit Class';
    document.getElementById('classId').value      = c.id;
    document.getElementById('classInput').value   = c.name;
    document.getElementById('classSection').value = c.section || '';

    clearMessage('classFormMsg');
    classModal.show();
}


// Save class

async function onSaveClass(e) {
    e.preventDefault();

    var id      = document.getElementById('classId').value;
    var name    = document.getElementById('classInput').value.trim();
    var section = document.getElementById('classSection').value.trim();

    clearMessage('classFormMsg');

    if (!name) { showMessage('classFormMsg', 'Class name is required.', 'warning'); return; }

    var result = id
        ? await apiCall('/api/admin/classes/' + id, 'PUT', { name, section })
        : await apiCall('/api/admin/classes', 'POST', { name, section });

    if (result && result.success) {
        classModal.hide();
        showMessage('message', id ? 'Class updated.' : 'Class added.', 'success');
        await loadClasses();
    } else {
        showMessage('classFormMsg', (result && result.error) || 'Something went wrong.', 'danger');
    }
}


// Delete class

function openDeleteModal(id) {
    deleteTargetId = id;
    deleteModal.show();
}

async function onConfirmDelete(e) {
    e.preventDefault();
    var result = await apiCall('/api/admin/classes/' + deleteTargetId, 'DELETE');
    if (result && result.success) {
        deleteModal.hide();
        showMessage('message', 'Class deleted.', 'success');
        await loadClasses();
    } else {
        showMessage('message', (result && result.error) || 'Delete failed.', 'danger');
    }
}



// Init

document.addEventListener('DOMContentLoaded', async function () {
    classModal     = new bootstrap.Modal(document.getElementById('classModal'));
    viewClassModal = new bootstrap.Modal(document.getElementById('viewClassModal'));
    deleteModal    = new bootstrap.Modal(document.getElementById('deleteModal'));

    document.getElementById('addClassBtn').addEventListener('click', openAddModal);
    document.getElementById('saveClassBtn').addEventListener('click', onSaveClass);
    document.getElementById('confirmDeleteBtn').addEventListener('click', onConfirmDelete);
    document.getElementById('searchClassBtn').addEventListener('click', applySearch);
    document.getElementById('clearClassBtn').addEventListener('click', clearSearch);

    // "Add" button inside class name row — clears input and focuses it
    var addClassInlineBtn = document.querySelector('#classRow .btn-search');
    if (addClassInlineBtn) {
        addClassInlineBtn.addEventListener('click', function () {
            var input = document.getElementById('classInput');
            input.value = '';
            input.focus();
        });
    }

    // Section "Add" button — shows quick-pick A/B/C/D/E chips
    var addSectionBtn = document.getElementById('addSectionInlineBtn');
    if (addSectionBtn) {
        addSectionBtn.addEventListener('click', function () {
            var container = document.getElementById('sectionQuickPick');
            if (container.children.length > 0) { container.innerHTML = ''; return; }
            ['A', 'B', 'C', 'D', 'E'].forEach(function (s) {
                var chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'btn btn-sm btn-outline-primary';
                chip.textContent = s;
                chip.addEventListener('click', function () {
                    document.getElementById('classSection').value = s;
                    container.innerHTML = '';
                });
                container.appendChild(chip);
            });
        });
    }

    await loadClasses();
});
