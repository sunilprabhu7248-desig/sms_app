var allData = [];
var filteredData = [];
var currentPage = 1;
var pageSize = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 5;

async function loadRelationships() {
    var data = await apiCall('/api/admin/relationships', 'GET');
    allData = Array.isArray(data) ? data : [];
    filteredData = allData.slice();
    currentPage = 1;
    renderRelationships();
}

function renderRelationships() {
    var data = filteredData || [];
    var container = document.getElementById('relContainer');
    container.innerHTML = '';

    if (!data || data.length === 0) {
        container.innerHTML = '<div class="alert alert-warning">No teacher assignments found. Go to <a href="/admin/assignments">Teacher Assignments</a> to set up the relationships.</div>';
        renderPagination(0);
        return;
    }

    var totalPages = Math.max(1, Math.ceil(data.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    var start = (currentPage - 1) * pageSize;
    var pageItems = data.slice(start, start + pageSize);

    pageItems.forEach(function(teacher) {
        var card = document.createElement('div');
        card.className = 'card mb-4 rel-card';

        var header = document.createElement('div');
        header.className = 'rel-card-header';

        var nameSpan = document.createElement('span');
        nameSpan.className = 'rel-teacher-name';
        nameSpan.textContent = teacher.teacher_name;

        var emailSpan = document.createElement('span');
        emailSpan.className = 'rel-teacher-email';
        emailSpan.textContent = teacher.email;

        var countSpan = document.createElement('span');
        countSpan.className = 'rel-assign-count';
        countSpan.textContent = teacher.assignments.length + ' assignment(s)';

        var nameWrap = document.createElement('div');
        nameWrap.appendChild(nameSpan);
        nameWrap.appendChild(emailSpan);

        header.appendChild(nameWrap);
        header.appendChild(countSpan);
        card.appendChild(header);

        if (!teacher.assignments || teacher.assignments.length === 0) {
            var noAssign = document.createElement('div');
            noAssign.className = 'rel-no-data';
            noAssign.textContent = 'No assignments yet.';
            card.appendChild(noAssign);
            container.appendChild(card);
            return;
        }

        teacher.assignments.forEach(function(a) {
            var assignBlock = document.createElement('div');
            assignBlock.className = 'rel-assign-block';

            var assignHeader = document.createElement('div');
            assignHeader.className = 'rel-assign-header';

            var subjectBadge = document.createElement('span');
            subjectBadge.className = 'rel-badge rel-badge-subject';
            subjectBadge.textContent = a.subject;

            var classBadge = document.createElement('span');
            classBadge.className = 'rel-badge rel-badge-class';
            classBadge.textContent = a.class;

            var stuCount = document.createElement('span');
            stuCount.className = 'rel-stu-count';
            stuCount.textContent = a.students.length + ' student(s)';

            assignHeader.appendChild(subjectBadge);
            assignHeader.appendChild(classBadge);
            assignHeader.appendChild(stuCount);
            assignBlock.appendChild(assignHeader);

            if (!a.students || a.students.length === 0) {
                var noStu = document.createElement('div');
                noStu.className = 'rel-no-data';
                noStu.textContent = 'No students enrolled in this class yet.';
                assignBlock.appendChild(noStu);
            } else {
                var table = document.createElement('table');
                table.className = 'table table-sm mb-0 rel-table';
                table.innerHTML = '<thead><tr><th>#</th><th>Student</th><th>Marks</th><th>Max Marks</th><th>Exam Type</th><th>Status</th></tr></thead>';

                var tbody = document.createElement('tbody');
                a.students.forEach(function(s, idx) {
                    var tr = document.createElement('tr');
                    var hasMarks = s.marks !== null && s.marks !== undefined;

                    var statusSpan = document.createElement('span');
                    statusSpan.className = hasMarks ? 'rel-status-done' : 'rel-status-pending';
                    statusSpan.textContent = hasMarks ? 'Entered' : 'Pending';

                    [
                        idx + 1,
                        s.student_name,
                        hasMarks ? s.marks : '-',
                        s.max_marks !== null && s.max_marks !== undefined ? s.max_marks : '-',
                        s.exam_type || '-'
                    ].forEach(function(val) {
                        var td = document.createElement('td');
                        td.textContent = val;
                        tr.appendChild(td);
                    });

                    var statusTd = document.createElement('td');
                    statusTd.appendChild(statusSpan);
                    tr.appendChild(statusTd);
                    tbody.appendChild(tr);
                });

                table.appendChild(tbody);
                assignBlock.appendChild(table);
            }

            card.appendChild(assignBlock);
        });

        container.appendChild(card);
    });

    renderPagination(totalPages);
}

function renderPagination(totalPages) {
    var container = document.getElementById('relationshipsPagination');
    if (!container) return;
    container.innerHTML = '';

    if (totalPages <= 1) return;

    function makeBtn(label, page, disabled, active) {
        var btn = document.createElement('button');
        btn.className = 'btn btn-sm ' + (active ? 'btn-primary-custom' : 'btn-outline-secondary') + ' me-1';
        btn.textContent = label;
        btn.disabled = disabled;
        btn.addEventListener('click', function() {
            currentPage = page;
            renderRelationships();
        });
        return btn;
    }

    container.appendChild(makeBtn('«', 1, currentPage === 1, false));
    container.appendChild(makeBtn('‹', currentPage - 1, currentPage === 1, false));

    var startPage = Math.max(1, currentPage - 2);
    var endPage = Math.min(totalPages, currentPage + 2);
    for (var p = startPage; p <= endPage; p++) {
        container.appendChild(makeBtn(p, p, false, p === currentPage));
    }

    container.appendChild(makeBtn('›', currentPage + 1, currentPage === totalPages, false));
    container.appendChild(makeBtn('»', totalPages, currentPage === totalPages, false));
}

document.getElementById('searchRelBtn').addEventListener('click', function() {
    var q = document.getElementById('searchRel').value.trim().toLowerCase();
    currentPage = 1;
    if (!q) {
        filteredData = allData.slice();
    } else {
        filteredData = allData.filter(function(t) {
            if (t.teacher_name.toLowerCase().indexOf(q) !== -1) return true;
            if (t.email && t.email.toLowerCase().indexOf(q) !== -1) return true;
            return t.assignments.some(function(a) {
                if (a.subject && a.subject.toLowerCase().indexOf(q) !== -1) return true;
                if (a.class && a.class.toLowerCase().indexOf(q) !== -1) return true;
                return a.students.some(function(s) {
                    return s.student_name && s.student_name.toLowerCase().indexOf(q) !== -1;
                });
            });
        });
    }
    renderRelationships();
});

document.getElementById('clearRelBtn').addEventListener('click', function() {
    document.getElementById('searchRel').value = '';
    filteredData = allData.slice();
    currentPage = 1;
    renderRelationships();
});

document.addEventListener('DOMContentLoaded', async function() {
    await loadRelationships();
});
