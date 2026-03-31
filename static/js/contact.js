// Contact page - Feedback form with validation

function setInvalid(fieldId, errId, msg) {
    var f = document.getElementById(fieldId);
    var e = document.getElementById(errId);
    if (f) { f.classList.add('is-invalid'); f.classList.remove('is-valid'); }
    if (e) e.textContent = msg;
}

function setValid(fieldId) {
    var f = document.getElementById(fieldId);
    if (f) { f.classList.remove('is-invalid'); f.classList.add('is-valid'); }
}

function clearValidation() {
    ['fbName', 'fbEmail', 'fbPhone', 'fbSubject'].forEach(function (id) {
        var f = document.getElementById(id);
        if (f) { f.classList.remove('is-invalid', 'is-valid'); }
    });
}

function isValidEmailAddress(email) {
    if (!email) return false;
    if (email.indexOf(' ') !== -1) return false;
    var atIndex = email.indexOf('@');
    var dotIndex = email.lastIndexOf('.');
    if (atIndex <= 0 || dotIndex <= atIndex + 1 || dotIndex >= email.length - 1) return false;
    return true;
}

function onlyDigits(value) {
    var result = '';
    for (var i = 0; i < value.length; i++) {
        var ch = value.charAt(i);
        if (ch >= '0' && ch <= '9') {
            result += ch;
        }
    }
    return result;
}

function validateFeedbackForm() {
    var isValid = true;

    var name = (document.getElementById('fbName').value || '').trim();
    if (!name) {
        setInvalid('fbName', 'fbNameErr', 'Full name is required.');
        isValid = false;
    } else if (name.length < 2) {
        setInvalid('fbName', 'fbNameErr', 'Name must be at least 2 characters.');
        isValid = false;
    } else {
        setValid('fbName');
    }

    var email = (document.getElementById('fbEmail').value || '').trim();
    if (!email) {
        setInvalid('fbEmail', 'fbEmailErr', 'Email address is required.');
        isValid = false;
    } else if (!isValidEmailAddress(email)) {
        setInvalid('fbEmail', 'fbEmailErr', 'Please enter a valid email address.');
        isValid = false;
    } else {
        setValid('fbEmail');
    }

    var phone = onlyDigits(document.getElementById('fbPhone').value || '');
    if (phone && phone.length < 10) {
        setInvalid('fbPhone', 'fbPhoneErr', 'Phone number must be at least 10 digits.');
        isValid = false;
    } else {
        setValid('fbPhone');
    }

    var subject = (document.getElementById('fbSubject').value || '').trim();
    if (!subject) {
        setInvalid('fbSubject', 'fbSubjectErr', 'Subject is required.');
        isValid = false;
    } else {
        setValid('fbSubject');
    }

    return isValid;
}

document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('submitFeedbackBtn');
    if (!btn) return;

    // Live validation on blur
    ['fbName', 'fbEmail', 'fbPhone', 'fbSubject'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('blur', function () { validateFeedbackForm(); });
    });

    // Phone digits only
    var phoneEl = document.getElementById('fbPhone');
    if (phoneEl) {
        phoneEl.addEventListener('input', function () {
            this.value = onlyDigits(this.value);
        });
    }

    btn.addEventListener('click', async function () {
        clearValidation();
        if (!validateFeedbackForm()) return;

        var alertEl   = document.getElementById('feedbackAlert');
        var btnText   = document.getElementById('submitFeedbackText');
        var spinner   = document.getElementById('submitFeedbackSpinner');

        btn.disabled = true;
        btnText.textContent = 'Sending...';
        spinner.classList.remove('d-none');

        var payload = {
            name   : document.getElementById('fbName').value.trim(),
            email  : document.getElementById('fbEmail').value.trim(),
            phone  : document.getElementById('fbPhone').value.trim(),
            subject: document.getElementById('fbSubject').value.trim(),
            message: document.getElementById('fbMessage').value.trim()
        };

        try {
            var resp = await fetch('/api/feedback', {
                method : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body   : JSON.stringify(payload)
            });
            var data = await resp.json();

            if (data.success) {
                alertEl.className  = 'alert alert-success';
                alertEl.textContent = '✅ Thank you! Your feedback has been submitted successfully.';
                alertEl.classList.remove('d-none');
                // Reset form
                ['fbName', 'fbEmail', 'fbPhone', 'fbSubject', 'fbMessage'].forEach(function (id) {
                    var el = document.getElementById(id);
                    if (el) { el.value = ''; el.classList.remove('is-valid', 'is-invalid'); }
                });
            } else {
                alertEl.className  = 'alert alert-danger';
                alertEl.textContent = '❌ ' + (data.error || 'Something went wrong. Please try again.');
                alertEl.classList.remove('d-none');
            }
        } catch (err) {
            alertEl.className  = 'alert alert-danger';
            alertEl.textContent = '❌ Network error. Please check your connection and try again.';
            alertEl.classList.remove('d-none');
        } finally {
            btn.disabled = false;
            btnText.textContent = 'Send Feedback';
            spinner.classList.add('d-none');
            setTimeout(function () { alertEl.classList.add('d-none'); }, 6000);
        }
    });
});
