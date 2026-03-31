// faculty.js - client-side search on the faculty page

function onFacultySearch() {
    var query = document.getElementById('facultySearch') ?
        document.getElementById('facultySearch').value.toLowerCase() : '';

    var cards = document.querySelectorAll('#facultyList .col-md-4');
    var i, card, name;
    for (i = 0; i < cards.length; i++) {
        card = cards[i];
        name = card.querySelector('h5') ? card.querySelector('h5').textContent.toLowerCase() : '';
        if (!query || name.indexOf(query) !== -1) {
            card.classList.remove('d-none');
        } else {
            card.classList.add('d-none');
        }
    }
}

document.addEventListener('DOMContentLoaded', function() {
    var searchEl = document.getElementById('facultySearch');
    if (searchEl) {
        searchEl.addEventListener('input', onFacultySearch);
    }
});
