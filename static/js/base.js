//Shared fetch helper (async/await + JSON)

async function apiCall(endpoint, method, data) {
    if (!method) method = 'GET';

    var config = {
        method  : method,
        headers : { 'Content-Type': 'application/json' }
    };

    if (data) {
        config.body = JSON.stringify(data);
    }

    try {
        var response = await fetch(endpoint, config);

        // If Flask-Login redirected to login page (session expired / not logged in)
        // the response will be HTML, not JSON - redirect the user to login
        var contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            window.location.href = '/login';
            return null;
        }

        var result = await response.json();
        return result;
    } catch (err) {
        console.error('apiCall error on ' + endpoint + ':', err);
        return { error: 'Network error. Please refresh and try again.' };
    }
}


// Show bootstrap alert message inside any element 

function showMessage(elementId, message, type) {
    if (!type) type = 'info';
    var el = document.getElementById(elementId);
    if (!el) return;
    el.innerHTML =
        '<div class="alert alert-' + type + ' alert-dismissible fade show">' +
            message +
            '<button type="button" class="btn-close" data-bs-dismiss="alert"></button>' +
        '</div>';
}


//Clear a message element 

function clearMessage(elementId) {
    var el = document.getElementById(elementId);
    if (el) el.innerHTML = '';
}


// Simple email check

function isValidEmail(email) {
    var atPos = email.indexOf('@');
    if (atPos < 1) return false;
    var afterAt = email.substring(atPos + 1);
    var dotPos  = afterAt.indexOf('.');
    if (dotPos < 1) return false;
    if (dotPos === afterAt.length - 1) return false;
    return true;
}


// Strip non-digits from a phone string 

function digitsOnly(value) {
    var result = '';
    for (var i = 0; i < value.length; i++) {
        var ch = value[i];
        if (ch >= '0' && ch <= '9') result += ch;
    }
    return result;
}


//  Sidebar toggle (mobile)

document.addEventListener('DOMContentLoaded', function () {
    var toggle  = document.getElementById('sidebarToggle');
    var sidebar = document.getElementById('sidebar');

    if (toggle && sidebar) {
        toggle.addEventListener('click', function (e) {
            e.preventDefault();
            sidebar.classList.toggle('open');
        });

        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', function (e) {
            if (window.innerWidth <= 768 &&
                !sidebar.contains(e.target) &&
                !toggle.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        });
    }

    // Highlight active sidebar link based on current URL
    var links = document.querySelectorAll('.sidebar-link');
    links.forEach(function (link) {
        link.addEventListener('click', function () {
            links.forEach(function (l) { l.classList.remove('active'); });
            link.classList.add('active');
        });

        if (link.href === window.location.href) {
            link.classList.add('active');
        }
    });
});


// Shared pagination helper - reads PAGE_SIZE and PAGE_WINDOW from window.APP_CONFIG
// Usage: renderPagination(containerId, currentPage, totalPages, totalRecords, onPageChange)

function renderPagination(containerId, currentPage, totalPages, totalRecords, onPageChange) {
    var container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    if (totalPages <= 1) return;

    var window_size = (window.APP_CONFIG && window.APP_CONFIG.TABLE_PAGE_WINDOW) || 2;

    var info = document.createElement('span');
    info.className   = 'text-muted me-3 align-self-center small';
    info.textContent = 'Page ' + currentPage + ' of ' + totalPages + ' (' + totalRecords + ' records)';
    container.appendChild(info);

    function makeBtn(label, page, disabled, active) {
        var btn = document.createElement('button');
        btn.className   = 'btn btn-sm ' + (active ? 'btn-primary-custom' : 'btn-outline-secondary') + ' me-1';
        btn.textContent = label;
        btn.disabled    = disabled;
        btn.addEventListener('click', function () { onPageChange(page); });
        return btn;
    }

    container.appendChild(makeBtn('«', 1, currentPage === 1, false));
    container.appendChild(makeBtn('‹', currentPage - 1, currentPage === 1, false));

    var startPage = Math.max(1, currentPage - window_size);
    var endPage   = Math.min(totalPages, currentPage + window_size);

    for (var p = startPage; p <= endPage; p++) {
        container.appendChild(makeBtn(p, p, false, p === currentPage));
    }

    container.appendChild(makeBtn('›', currentPage + 1, currentPage === totalPages, false));
    container.appendChild(makeBtn('»', totalPages, currentPage === totalPages, false));
}
