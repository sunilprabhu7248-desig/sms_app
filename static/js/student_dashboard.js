// student_dashboard.js - client-side pagination for marks table

(function () {
    var pageSize     = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_SIZE) || 10;
    var currentPage  = 1;
    var allRows      = [];
    var filteredRows = [];

    function collectRows() {
        var tbody = document.getElementById('marksBody');
        if (!tbody) return;
        allRows      = Array.from(tbody.querySelectorAll('tr[data-row]'));
        filteredRows = allRows.slice();
    }

    function applySearch() {
        var q = document.getElementById('searchMark')
            ? document.getElementById('searchMark').value.toLowerCase()
            : '';
        filteredRows = allRows.filter(function (tr) {
            return tr.textContent.toLowerCase().indexOf(q) !== -1;
        });
        currentPage = 1;
        renderPage();
    }

    function clearSearch() {
        var inp = document.getElementById('searchMark');
        if (inp) inp.value = '';
        filteredRows = allRows.slice();
        currentPage  = 1;
        renderPage();
    }

    function renderPage() {
        var totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;

        var start = (currentPage - 1) * pageSize;
        var end   = start + pageSize;

        // Hide all rows first
        allRows.forEach(function (tr) { tr.classList.add('d-none'); });

        // Show rows in current page window with correct serial numbers
        var pageRowIndex = 0;
        filteredRows.forEach(function (tr, i) {
            if (i >= start && i < end) {
                tr.classList.remove('d-none');
                var firstTd = tr.querySelector('td');
                if (firstTd) firstTd.textContent = start + pageRowIndex + 1;
                pageRowIndex++;
            }
        });

        // Show/hide no-results row
        var noRow = document.getElementById('marksNoRow');
        if (noRow) {
            if (filteredRows.length === 0) { noRow.classList.remove('d-none'); }
            else                           { noRow.classList.add('d-none');    }
        }

        // FIX: was calling undefined renderTable(); correct function is renderPage()
        renderPagination('marksPagination', currentPage, totalPages, filteredRows.length, function (p) {
            currentPage = p;
            renderPage();
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        collectRows();

        var searchBtn = document.getElementById('searchMarkBtn');
        var clearBtn  = document.getElementById('clearMarkBtn');
        var searchInp = document.getElementById('searchMark');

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
