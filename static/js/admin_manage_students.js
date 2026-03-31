var studentModal     = null;
var viewStudentModal = null;
var deleteModal      = null;
var deleteTargetId   = null;
var allStudents      = [];
var filteredStudents = [];
var allClasses       = [];
var currentPage      = 1;
var pageSize         = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 10;
var SECTION_OPTIONS  = ['A', 'B', 'C', 'D', 'E'];

// ── Load ──────────────────────────────────────────────────────────────────────

async function loadStudents() {
    var data = await apiCall('/api/admin/students', 'GET');
    allStudents      = Array.isArray(data) ? data.sort(function(a,b){ return a.id - b.id; }) : [];
    filteredStudents = allStudents.slice();
    currentPage      = 1;
    updateSectionOptionsFromClasses();
    renderTable();
}

async function loadClassList() {
    var data   = await apiCall('/api/classes', 'GET');
    allClasses = Array.isArray(data) ? data : [];
    updateSectionOptionsFromClasses();
}

function updateSectionOptionsFromClasses() {
    var sections = new Set(SECTION_OPTIONS.map(function(s){ return s.toUpperCase(); }));
    allClasses.forEach(function(c) {
        if (c.section && c.section.trim()) {
            sections.add(c.section.trim().toUpperCase());
        }
    });
    allStudents.forEach(function(s) {
        if (s.section && s.section.trim()) {
            sections.add(s.section.trim().toUpperCase());
        }
    });
    SECTION_OPTIONS = Array.from(sections).sort();
}

async function addClassInline() {
    var input = document.getElementById('studentClassInput');
    var section = document.getElementById('studentSectionInput').value.trim().toUpperCase();
    var name = input.value.trim();
    if (!name) {
        showMessage('studentFormMsg', 'Type a class name before adding.', 'warning');
        return;
    }

    var existing = allClasses.find(function(c){ return c.name.toLowerCase() === name.toLowerCase(); });
    if (existing) {
        document.getElementById('studentClassId').value = existing.id;
        input.value = existing.name;
        if (existing.section) {
            document.getElementById('studentSectionInput').value = existing.section;
        }
        showMessage('studentFormMsg', 'Class already exists and is selected.', 'success');
        return;
    }

    var payload = { name: name, section: section, academic_year: '' };
    var result = await apiCall('/api/admin/classes', 'POST', payload);
    if (result && result.success) {
        await loadClassList();
        var added = allClasses.find(function(c){ return c.name.toLowerCase() === name.toLowerCase(); });
        if (added) {
            document.getElementById('studentClassId').value = added.id;
            input.value = added.name;
            showMessage('studentFormMsg', 'New class added and selected.', 'success');
        } else {
            showMessage('studentFormMsg', 'New class added.', 'success');
        }
        populateClassDropdown('');
    } else {
        showMessage('studentFormMsg', (result && result.error) || 'Could not add class.', 'danger');
    }
}

function addSectionInline() {
    var input = document.getElementById('studentSectionInput');
    var section = input.value.trim().toUpperCase();
    if (!section) {
        showMessage('studentFormMsg', 'Type a section code before adding.', 'warning');
        return;
    }
    if (SECTION_OPTIONS.indexOf(section) === -1) {
        SECTION_OPTIONS.push(section);
        SECTION_OPTIONS.sort();
    }
    input.value = section;
    populateSectionDropdown();
    showMessage('studentFormMsg', 'Section added.', 'success');}

// ── Search ────────────────────────────────────────────────────────────────────

function applySearch() {
    var q = document.getElementById('searchStudent').value.toLowerCase();
    filteredStudents = allStudents.filter(function(s) {
        return (s.name + ' ' + s.email + ' ' + (s.class || '')).toLowerCase().indexOf(q) !== -1;
    });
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

    if (pageData.length === 0) {
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.colSpan = 9; td.className = 'text-center text-muted py-4';
        td.textContent = 'No students found.';
        tr.appendChild(td); tbody.appendChild(tr);
        renderPagination('studentsPagination', currentPage, totalPages, filteredStudents.length, function(p){ currentPage = p; renderTable(); });
        return;
    }

    pageData.forEach(function(s, i) {
        var tr = document.createElement('tr');

        var tdIdx = document.createElement('td');
        tdIdx.textContent = start + i + 1;
        tr.appendChild(tdIdx);

        [s.name, s.email, s.phone || '-', s.class || '-', s.section || '-', s.teachers || '-', s.marks_count || 0].forEach(function(val) {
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
        viewBtn.addEventListener('click', function() { openViewModal(s.id); });

        var editBtn = document.createElement('button');
        editBtn.className   = 'btn-edit';
        editBtn.textContent = 'E';
        editBtn.title       = 'Edit';
        editBtn.addEventListener('click', function() { openEditModal(s.id); });

        var delBtn = document.createElement('button');
        delBtn.className   = 'btn-del';
        delBtn.textContent = 'D';
        delBtn.title       = 'Delete';
        delBtn.addEventListener('click', function() { openDeleteModal(s.id); });

        actionTd.appendChild(viewBtn);
        actionTd.appendChild(editBtn);
        actionTd.appendChild(delBtn);
        tr.appendChild(actionTd);
        tbody.appendChild(tr);
    });

    renderPagination('studentsPagination', currentPage, totalPages, filteredStudents.length, function(p){ currentPage = p; renderTable(); });
}

// ── Class dropdown helper ─────────────────────────────────────────────────────

function populateClassDropdown(filterText) {
    var input    = document.getElementById('studentClassInput');
    var dropdown = document.getElementById('classDropdown');
    var q        = (filterText !== undefined ? filterText : input.value).toLowerCase();

    var list = q
        ? allClasses.filter(function(c){ return c.name.toLowerCase().indexOf(q) !== -1; })
        : allClasses;

    dropdown.innerHTML = '';
    list.forEach(function(c) {
        var div = document.createElement('div');
        div.className   = 'combo-option';

        var label = document.createElement('span');
        label.textContent = c.name;
        div.appendChild(label);

        var removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'combo-remove-btn';
        removeBtn.textContent = '×';
        removeBtn.title = 'Remove class';
        removeBtn.addEventListener('mousedown', function(e) {
            e.preventDefault();
            e.stopPropagation();
            removeClassOption(c.id, c.name);
        });

        div.addEventListener('mousedown', function(e) {
            if (e.target.closest && e.target.closest('.combo-remove-btn')) return;
            e.preventDefault();
            input.value = c.name;
            document.getElementById('studentClassId').value = c.id;
            if (c.section) {
                var sectionInput = document.getElementById('studentSectionInput');
                if (sectionInput) sectionInput.value = c.section;
            }
            dropdown.classList.remove('open');
        });
        div.appendChild(removeBtn);
        dropdown.appendChild(div);
    });
    dropdown.classList.toggle('open', list.length > 0);
}

function populateSectionDropdown() {
    var input    = document.getElementById('studentSectionInput');
    var dropdown = document.getElementById('sectionDropdown');
    var q        = (input.value || '').toUpperCase();
    var list     = SECTION_OPTIONS.filter(function(s){ return s.indexOf(q) !== -1; });

    dropdown.innerHTML = '';
    list.forEach(function(s) {
        var div = document.createElement('div');
        div.className   = 'combo-option';

        var label = document.createElement('span');
        label.textContent = s;
        div.appendChild(label);

        var removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'combo-remove-btn';
        removeBtn.textContent = '×';
        removeBtn.title = 'Remove section';
        removeBtn.addEventListener('mousedown', function(e) {
            e.preventDefault();
            e.stopPropagation();
            removeSectionOption(s);
        });

        div.addEventListener('mousedown', function(e) {
            if (e.target.closest && e.target.closest('.combo-remove-btn')) return;
            e.preventDefault();
            input.value = s;
            dropdown.classList.remove('open');
        });
        div.appendChild(removeBtn);
        dropdown.appendChild(div);
    });

    if (list.length === 0 && q) {
        var div = document.createElement('div');
        div.className   = 'combo-option combo-add-new';
        div.textContent = 'Add Section "' + q + '"';
        div.addEventListener('mousedown', function(e) {
            e.preventDefault();
            input.value = q;
            addSectionInline();
            dropdown.classList.remove('open');
        });
        dropdown.appendChild(div);
    }
    dropdown.classList.add('open');
}

function removeSectionOption(section) {
    section = (section || '').trim().toUpperCase();
    if (!section) return;
    SECTION_OPTIONS = SECTION_OPTIONS.filter(function(s){ return s !== section; });
    var input = document.getElementById('studentSectionInput');
    if (input && input.value.trim().toUpperCase() === section) {
        input.value = '';
    }
    populateSectionDropdown();
    showMessage('studentFormMsg', 'Section removed.', 'success');
}

async function removeClassOption(classId, className) {
    if (!classId) return;
    var result = await apiCall('/api/admin/classes/' + classId, 'DELETE');
    if (result && result.success) {
        if (document.getElementById('studentClassId').value === String(classId)) {
            document.getElementById('studentClassId').value = '';
            document.getElementById('studentClassInput').value = '';
        }
        await loadClassList();
        populateClassDropdown('');
        showMessage('studentFormMsg', 'Class removed.', 'success');
    } else {
        showMessage('studentFormMsg', (result && result.error) || 'Failed to remove class.', 'danger');
    }
}

function setupModalCombos() {
    var classInput    = document.getElementById('studentClassInput');
    var classDropdown = document.getElementById('classDropdown');
    var sectInput     = document.getElementById('studentSectionInput');
    var sectDropdown  = document.getElementById('sectionDropdown');

    // Class input — show dropdown on focus/type, set hidden id on match
    classInput.addEventListener('focus', function() { populateClassDropdown(''); });
    classInput.addEventListener('input', function() {
        populateClassDropdown(this.value);
        // Clear stored id if user is typing freely
        var match = allClasses.find(function(c){ return c.name.toLowerCase() === classInput.value.toLowerCase(); });
        document.getElementById('studentClassId').value = match ? match.id : '';
    });
    classInput.addEventListener('blur', function() {
        setTimeout(function(){ classDropdown.classList.remove('open'); }, 200);
    });

    // Section input — show preset options on focus
    sectInput.addEventListener('focus', function() { populateSectionDropdown(); });
    sectInput.addEventListener('blur',  function() {
        setTimeout(function(){ sectDropdown.classList.remove('open'); }, 200);
    });

    // "+ Add" button for class — clears and shows all classes
    document.getElementById('addClassInlineBtn').addEventListener('click', function() {
        addClassInline();
    });

    document.getElementById('addSectionInlineBtn').addEventListener('click', function() {
        addSectionInline();
    });
}

// ── Add modal ─────────────────────────────────────────────────────────────────

function openAddModal() {
    document.getElementById('studentModalTitle').textContent = 'Add Student';
    ['studentId','studentName','studentEmail','studentPhone',
     'studentClassId','studentClassInput','studentSectionInput',
     'studentAddress','studentParentName','studentParentPhone'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.value = '';
    });
    clearMessage('studentFormMsg');
    studentModal.show();
}

// ── View modal ────────────────────────────────────────────────────────────────

function openViewModal(id) {
    var s = allStudents.find(function(x){ return x.id === id; });
    if (!s) return;
    document.getElementById('viewStudentName').textContent        = s.name || '-';
    document.getElementById('viewStudentEmail').textContent       = s.email || '-';
    document.getElementById('viewStudentPhone').textContent       = s.phone || '-';
    document.getElementById('viewStudentClass').textContent       = s.class || '-';
    document.getElementById('viewStudentSection').textContent     = s.section || '-';
    document.getElementById('viewStudentAddress').textContent     = s.address || '-';
    document.getElementById('viewStudentMarks').textContent       = s.marks_count != null ? s.marks_count : '-';
    document.getElementById('viewStudentParentName').textContent  = s.parentname || '-';
    document.getElementById('viewStudentParentPhone').textContent = s.parentphone || '-';
    document.getElementById('viewStudentTeachers').textContent    = s.teachers || '-';
    viewStudentModal.show();
}

// ── Edit modal ────────────────────────────────────────────────────────────────

function openEditModal(id) {
    var s = allStudents.find(function(x){ return x.id === id; });
    if (!s) return;
    document.getElementById('studentModalTitle').textContent = 'Edit Student';
    document.getElementById('studentId').value           = s.id;
    document.getElementById('studentName').value         = s.name || '';
    document.getElementById('studentEmail').value        = s.email || '';
    document.getElementById('studentPhone').value        = s.phone || '';
    document.getElementById('studentClassId').value      = s.classid || '';
    document.getElementById('studentClassInput').value   = (s.class && s.class !== '-') ? s.class : (s.class_name || '');
    document.getElementById('studentSectionInput').value = s.section || '';
    document.getElementById('studentAddress').value      = s.address || '';
    document.getElementById('studentParentName').value   = s.parentname || '';
    document.getElementById('studentParentPhone').value  = s.parentphone || '';
    clearMessage('studentFormMsg');
    studentModal.show();
}

// ── Save ──────────────────────────────────────────────────────────────────────

async function onSaveStudent(e) {
    e.preventDefault();
    var id          = document.getElementById('studentId').value;
    var name        = document.getElementById('studentName').value.trim();
    var email       = document.getElementById('studentEmail').value.trim();
    var phone       = digitsOnly(document.getElementById('studentPhone').value);
    var classid     = document.getElementById('studentClassId').value || null;
    var class_name  = document.getElementById('studentClassInput').value.trim();
    var section     = document.getElementById('studentSectionInput').value.trim().toUpperCase();
    var address     = document.getElementById('studentAddress').value.trim();
    var parentname  = document.getElementById('studentParentName').value.trim();
    var parentphone = digitsOnly(document.getElementById('studentParentPhone').value);

    clearMessage('studentFormMsg');
    if (!name)                { showMessage('studentFormMsg', 'Name is required.', 'warning'); return; }
    if (!isValidEmail(email)) { showMessage('studentFormMsg', 'Please enter a valid email.', 'warning'); return; }

    var btn = document.getElementById('saveStudentBtn');
    btn.disabled = true; btn.textContent = 'Saving…';

    var payload = {
        name: name, email: email, phone: phone,
        classid: classid ? parseInt(classid) : null,
        class_name: class_name, section: section,
        address: address, parentname: parentname, parentphone: parentphone
    };

    var result = id
        ? await apiCall('/api/admin/students/' + id, 'PUT', payload)
        : await apiCall('/api/admin/students', 'POST', payload);

    btn.disabled = false; btn.textContent = 'Save';

    if (result && result.success) {
        studentModal.hide();
        showMessage('message', id ? 'Student updated.' : 'Student added. Credentials emailed.', 'success');
        await loadClassList();
        await loadStudents();
    } else {
        showMessage('studentFormMsg', (result && result.error) || 'Something went wrong.', 'danger');
    }
}

// ── Delete ────────────────────────────────────────────────────────────────────

function openDeleteModal(id) {
    deleteTargetId = id;
    deleteModal.show();
}

async function onConfirmDelete(e) {
    e.preventDefault();
    var result = await apiCall('/api/admin/students/' + deleteTargetId, 'DELETE');
    if (result && result.success) {
        deleteModal.hide();
        showMessage('message', 'Student deleted.', 'success');
        await loadStudents();
    } else {
        showMessage('message', (result && result.error) || 'Delete failed.', 'danger');
    }
}

// ── Phone input ───────────────────────────────────────────────────────────────

document.getElementById('studentPhone').addEventListener('input', function() { this.value = digitsOnly(this.value); });
document.getElementById('studentParentPhone').addEventListener('input', function() { this.value = digitsOnly(this.value); });

// ── Init ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async function() {
    studentModal     = new bootstrap.Modal(document.getElementById('studentModal'));
    viewStudentModal = new bootstrap.Modal(document.getElementById('viewStudentModal'));
    deleteModal      = new bootstrap.Modal(document.getElementById('deleteModal'));

    document.getElementById('addStudentBtn').addEventListener('click',    openAddModal);
    document.getElementById('saveStudentBtn').addEventListener('click',   onSaveStudent);
    document.getElementById('confirmDeleteBtn').addEventListener('click', onConfirmDelete);
    document.getElementById('searchStudentBtn').addEventListener('click', applySearch);
    document.getElementById('clearStudentBtn').addEventListener('click', function() {
        document.getElementById('searchStudent').value = '';
        filteredStudents = allStudents.slice();
        currentPage = 1;
        renderTable();
    });

    await loadClassList();
    setupModalCombos();
    await loadStudents();
});
