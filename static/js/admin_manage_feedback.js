var viewFeedbackModal  = null;
var deleteFeedbackModal = null;
var deleteTargetId     = null;
var allFeedback        = [];
var filteredFeedback   = [];
var currentPage        = 1;
var pageSize           = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 10;

async function loadFeedback() {
    var data     = await apiCall('/api/admin/feedback', 'GET');
    allFeedback  = Array.isArray(data) ? data : [];
    filteredFeedback = allFeedback.slice();
    currentPage  = 1;
    document.getElementById('feedbackCount').textContent = allFeedback.length + ' total';
    renderTable();
}

function applySearch() {
    var q = document.getElementById('searchFeedback').value.toLowerCase();
    filteredFeedback = allFeedback.filter(function (f) {
        return (f.name + ' ' + f.email + ' ' + (f.subject || '')).toLowerCase().indexOf(q) !== -1;
    });
    currentPage = 1;
    renderTable();
}

function renderTable() {
    var tbody      = document.getElementById('feedbackBody');
    var totalPages = Math.max(1, Math.ceil(filteredFeedback.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    var start    = (currentPage - 1) * pageSize;
    var pageData = filteredFeedback.slice(start, start + pageSize);

    tbody.innerHTML = '';

    if (pageData.length === 0) {
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.colSpan = 7; td.className = 'text-center text-muted py-4';
        td.textContent = 'No feedback found.';
        tr.appendChild(td); tbody.appendChild(tr);
        renderPagination('feedbackPagination', currentPage, totalPages, filteredFeedback.length, function (p) { currentPage = p; renderTable(); });
        return;
    }

    pageData.forEach(function (f, i) {
        var tr = document.createElement('tr');

        var tdNum = document.createElement('td');
        tdNum.textContent = start + i + 1;
        tr.appendChild(tdNum);

        [f.name, f.email, f.phone || '-', f.subject || '-'].forEach(function (val) {
            var td = document.createElement('td');
            td.textContent = val;
            tr.appendChild(td);
        });

        var tdDate = document.createElement('td');
        tdDate.textContent = f.created_at ? new Date(f.created_at).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '-';
        tr.appendChild(tdDate);

        var actionTd = document.createElement('td');

        var viewBtn = document.createElement('button');
        viewBtn.className   = 'btn-view me-1';
        viewBtn.textContent = 'V';
        viewBtn.title       = 'View';
        viewBtn.addEventListener('click', (function(fb){ return function(){ openViewModal(fb); }; })(f));

        var delBtn = document.createElement('button');
        delBtn.className   = 'btn-del';
        delBtn.textContent = 'D';
        delBtn.title       = 'Delete';
        delBtn.addEventListener('click', (function(fid){ return function(){ openDeleteModal(fid); }; })(f.id));

        actionTd.appendChild(viewBtn);
        actionTd.appendChild(delBtn);
        tr.appendChild(actionTd);
        tbody.appendChild(tr);
    });

    renderPagination('feedbackPagination', currentPage, totalPages, filteredFeedback.length, function (p) { currentPage = p; renderTable(); });
}

function openViewModal(f) {
    document.getElementById('vfbName').textContent    = f.name    || '-';
    document.getElementById('vfbEmail').textContent   = f.email   || '-';
    document.getElementById('vfbPhone').textContent   = f.phone   || '-';
    document.getElementById('vfbSubject').textContent = f.subject || '-';
    document.getElementById('vfbMessage').textContent = f.message || '-';
    document.getElementById('vfbDate').textContent    = f.created_at
        ? new Date(f.created_at).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })
        : '-';
    viewFeedbackModal.show();
}

function openDeleteModal(id) {
    deleteTargetId = id;
    deleteFeedbackModal.show();
}

async function onConfirmDelete(e) {
    e.preventDefault();
    var result = await apiCall('/api/admin/feedback/' + deleteTargetId, 'DELETE');
    if (result && result.success) {
        deleteFeedbackModal.hide();
        showMessage('message', 'Feedback deleted.', 'success');
        await loadFeedback();
    } else {
        showMessage('message', (result && result.error) || 'Delete failed.', 'danger');
    }
}

document.getElementById('searchFeedback').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') applySearch();
});

document.addEventListener('DOMContentLoaded', async function () {
    viewFeedbackModal   = new bootstrap.Modal(document.getElementById('viewFeedbackModal'));
    deleteFeedbackModal = new bootstrap.Modal(document.getElementById('deleteFeedbackModal'));

    document.getElementById('searchFeedbackBtn').addEventListener('click', applySearch);
    document.getElementById('clearFeedbackBtn').addEventListener('click', function () {
        document.getElementById('searchFeedback').value = '';
        filteredFeedback = allFeedback.slice();
        currentPage = 1;
        renderTable();
    });
    document.getElementById('confirmDeleteFeedbackBtn').addEventListener('click', onConfirmDelete);

    await loadFeedback();
});
