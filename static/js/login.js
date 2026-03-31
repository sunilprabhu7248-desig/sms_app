document.addEventListener('DOMContentLoaded', function () {

    //  Tab panel switching 
    var tabs   = document.querySelectorAll('.login-tab');
    var panels = document.querySelectorAll('.login-panel');

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function (e) {
            e.preventDefault();
            var targetId = tab.getAttribute('data-panel');

            // Update tab active state
            tabs.forEach(function (t) { t.classList.remove('active'); });
            tab.classList.add('active');

            // Show only the matching panel
            panels.forEach(function (panel) {
                if (panel.id === targetId) {
                    panel.classList.remove('d-none');
                } else {
                    panel.classList.add('d-none');
                }
            });
        });
    });

    // Show / hide password 
    document.getElementById('showPw').addEventListener('change', function () {
        var pwInput  = document.getElementById('loginPassword');
        pwInput.type = this.checked ? 'text' : 'password';
    });

    // Login button
    document.getElementById('loginBtn').addEventListener('click', async function (e) {
        e.preventDefault();

        var email    = document.getElementById('loginEmail').value.trim();
        var password = document.getElementById('loginPassword').value.trim();

        clearMessage('loginMessage');

        if (!email || !password) {
            showMessage('loginMessage', 'Please enter email and password.', 'warning');
            return;
        }

        if (!isValidEmail(email)) {
            showMessage('loginMessage', 'Please enter a valid email address.', 'warning');
            return;
        }

        var btn      = document.getElementById('loginBtn');
        btn.disabled = true;
        btn.textContent = 'Signing in...';

        var result = await apiCall('/api/login', 'POST', { email: email, password: password });

        btn.disabled    = false;
        btn.textContent = 'Sign In';

        if (result && result.success) {
            window.location.href = result.redirect;
        } else {
            showMessage('loginMessage', (result && result.message) || 'Network error. Please try again.', 'danger');
        }
    });

    //Forgot password button
    document.getElementById('forgotBtn').addEventListener('click', async function (e) {
        e.preventDefault();

        var email = document.getElementById('forgotEmail').value.trim();
        clearMessage('forgotMessage');

        if (!email) {
            showMessage('forgotMessage', 'Please enter your email.', 'warning');
            return;
        }

        if (!isValidEmail(email)) {
            showMessage('forgotMessage', 'Please enter a valid email address.', 'warning');
            return;
        }

        var btn          = document.getElementById('forgotBtn');
        btn.disabled     = true;
        btn.textContent  = 'Sending...';

        var result = await apiCall('/api/forgot-password', 'POST', { email: email });

        btn.disabled    = false;
        btn.textContent = 'Send Temporary Password';

        if (result && result.success) {
            showMessage('forgotMessage', result.message, 'success');
        } else {
            showMessage('forgotMessage', (result && result.message) || 'Network error. Please try again.', 'danger');
        }
    });

});
