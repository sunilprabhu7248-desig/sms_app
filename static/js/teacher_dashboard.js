// teacher_dashboard.js - client-side pagination for Subject Assignments table

(function () {
    var pageSize    = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 3;
    var currentPage = 1;
    var allRows     = [];
    var filteredRows = [];

    function collectRows() {
        var tbody = document.getElementById('assignmentsBody');
        if (!tbody) return;
        allRows = Array.from(tbody.querySelectorAll('tr[data-row]'));
        filteredRows = allRows.slice();
    }

    function applySearch() {
        var q = document.getElementById('searchAssignment')
            ? document.getElementById('searchAssignment').value.toLowerCase()
            : '';
        filteredRows = allRows.filter(function (tr) {
            return tr.textContent.toLowerCase().indexOf(q) !== -1;
        });
        currentPage = 1;
        renderPage();
    }

    function clearSearch() {
        var inp = document.getElementById('searchAssignment');
        if (inp) inp.value = '';
        filteredRows = allRows.slice();
        currentPage = 1;
        renderPage();
    }

    function renderPage() {
        var totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;

        var start = (currentPage - 1) * pageSize;
        var end   = start + pageSize;

        allRows.forEach(function (tr) { tr.classList.add('d-none'); });
        filteredRows.forEach(function (tr, i) {
            if (i >= start && i < end) { tr.classList.remove('d-none'); } else { tr.classList.add('d-none'); }
            var firstTd = tr.querySelector('td');
            if (firstTd) firstTd.textContent = start + i + 1;
        });

        var noRow = document.getElementById('assignmentsNoRow');
        if (noRow) { if (filteredRows.length === 0) { noRow.classList.remove('d-none'); } else { noRow.classList.add('d-none'); } }

        renderPagination('assignmentsPagination', currentPage, totalPages, filteredRows.length, function (p) { currentPage = p; renderTable(); });
    }

        document.addEventListener('DOMContentLoaded', function () {
        collectRows();


        var searchBtn = document.getElementById('searchAssignmentBtn');
        var clearBtn  = document.getElementById('clearAssignmentBtn');
        var searchInp = document.getElementById('searchAssignment');

        if (searchBtn) searchBtn.addEventListener('click', applySearch);
        if (clearBtn)  clearBtn.addEventListener('click',  clearSearch);
        if (searchInp) {
            searchInp.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') applySearch();
            });
        }

        renderPage();
    });
})();
