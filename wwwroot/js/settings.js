// ========================================
// SETTINGS PAGE SCRIPT
// ========================================

const USER_API = "/api/Auth/current";
const DONOR_API = "/api/Donor";
const REQUEST_API = "/api/Request";
const NOTIFICATION_API = "/api/Notification";

// ========================================
// HELPER FUNCTIONS
// ========================================

function getToken() {
    return localStorage.getItem('token');
}

function authHeaders() {
    var token = getToken();
    return {
        'Authorization': token ? 'Bearer ' + token : '',
        'Content-Type': 'application/json'
    };
}

function showToast(message, isError) {
    var existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<i class="fa-solid ' + (isError ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + message;
    document.body.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 3000);
}

// ========================================
// UPDATE SIDEBAR BADGES
// ========================================

async function updateSidebarBadges() {
    try {
        var donorsRes = await fetch(DONOR_API);
        if (donorsRes.ok) {
            var donors = await donorsRes.json();
            var donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = donors.length;
        }

        var requestsRes = await fetch(REQUEST_API);
        if (requestsRes.ok) {
            var requests = await requestsRes.json();
            var pending = 0;
            for (var i = 0; i < requests.length; i++) {
                if (requests[i].status === "Pending") pending++;
            }
            var requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pending;
        }

        var notifRes = await fetch(NOTIFICATION_API + '/unread');
        if (notifRes.ok) {
            var unread = await notifRes.json();
            var notifBadge = document.getElementById('notifBadge');
            if (notifBadge) {
                if (unread.length > 0) {
                    notifBadge.innerText = unread.length;
                    notifBadge.style.display = 'inline-block';
                } else {
                    notifBadge.innerText = '0';
                    notifBadge.style.display = 'none';
                }
            }
        }
    } catch (error) {
        console.error("Error updating badges:", error);
    }
}

// ========================================
// LOAD USER DATA
// ========================================

function loadUserData() {
    var savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            var user = JSON.parse(savedUser);

            document.getElementById('userName').innerText = user.name || 'Admin';
            document.getElementById('userEmail').innerText = user.email || 'admin@bbms.com';
            document.getElementById('userAvatar').innerText = (user.name || 'A').charAt(0).toUpperCase();

            // Load settings form
            var settingsName = document.getElementById('settingsName');
            var settingsEmail = document.getElementById('settingsEmail');
            var settingsRole = document.getElementById('settingsRole');
            var settingsMemberSince = document.getElementById('settingsMemberSince');

            if (settingsName) settingsName.value = user.name || '';
            if (settingsEmail) settingsEmail.value = user.email || '';
            if (settingsRole) settingsRole.value = user.role || 'Admin';
            if (settingsMemberSince) settingsMemberSince.value = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A';
        } catch (e) {
            console.error("Error loading user data:", e);
        }
    }
}

// ========================================
// TAB SWITCHING
// ========================================

function initTabs() {
    var tabs = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
        tabs[i].addEventListener('click', function () {
            var tabId = this.getAttribute('data-tab');

            var allTabs = document.querySelectorAll('.tab-btn');
            for (var j = 0; j < allTabs.length; j++) {
                allTabs[j].classList.remove('active');
            }
            var allContents = document.querySelectorAll('.tab-content');
            for (var j = 0; j < allContents.length; j++) {
                allContents[j].classList.remove('active');
            }

            this.classList.add('active');
            var activeContent = document.getElementById(tabId + 'Tab');
            if (activeContent) activeContent.classList.add('active');

            // Clear password fields when switching to password tab
            if (tabId === 'password') {
                clearPasswordFields();
            }
        });
    }
}

// ========================================
// CLEAR PASSWORD FIELDS
// ========================================

function clearPasswordFields() {
    var currentPwd = document.getElementById('currentPwd');
    var newPwd = document.getElementById('newPwd');
    var confirmPwd = document.getElementById('confirmPwd');

    if (currentPwd) currentPwd.value = '';
    if (newPwd) newPwd.value = '';
    if (confirmPwd) confirmPwd.value = '';
}

// ========================================
// PROFILE SETTINGS
// ========================================

async function updateProfileSettings() {
    var newName = document.getElementById('settingsName').value;
    var newEmail = document.getElementById('settingsEmail').value;

    if (!newName && !newEmail) {
        showToast("No changes to save", true);
        return;
    }

    var token = getToken();
    if (!token) {
        showToast("Please login again", true);
        window.location.href = 'index.html';
        return;
    }

    try {
        var response = await fetch('/api/Auth/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({ name: newName, email: newEmail })
        });

        console.log("Profile update response status:", response.status);

        var result = await response.json();
        console.log("Profile update response:", result);

        if (response.ok) {
            var user = {
                id: result.id,
                name: result.name || newName,
                email: result.email || newEmail,
                role: result.role || 'Admin',
                createdAt: result.createdAt
            };
            localStorage.setItem('user', JSON.stringify(user));
            loadUserData();
            showToast("Profile updated successfully", false);
        } else {
            showToast(result.message || "Failed to update profile", true);
        }
    } catch (error) {
        console.error("Error updating profile:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// CHANGE PASSWORD
// ========================================

async function changePasswordSettings() {
    var currentPwd = document.getElementById('currentPwd').value;
    var newPwd = document.getElementById('newPwd').value;
    var confirmPwd = document.getElementById('confirmPwd').value;

    if (!currentPwd || !newPwd) {
        showToast("Please fill all fields", true);
        return;
    }

    if (newPwd !== confirmPwd) {
        showToast("New passwords do not match", true);
        return;
    }

    if (newPwd.length < 6) {
        showToast("Password must be at least 6 characters", true);
        return;
    }

    var token = getToken();
    if (!token) {
        showToast("Please login again", true);
        window.location.href = 'index.html';
        return;
    }

    try {
        var response = await fetch('/api/Auth/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({ currentPassword: currentPwd, newPassword: newPwd })
        });

        console.log("Password change response status:", response.status);

        var result = await response.json();
        console.log("Password change response:", result);

        if (response.ok) {
            showToast("Password changed successfully", false);
            clearPasswordFields();
        } else {
            showToast(result.message || "Failed to change password", true);
        }
    } catch (error) {
        console.error("Error changing password:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// SETTINGS ACTIONS
// ========================================

function setupTwoFactor() {
    showToast("2FA setup will be available soon", false);
}

function exportData() {
    showToast("Exporting data... This feature will be available soon", false);
}

function clearCache() {
    localStorage.removeItem('user');
    localStorage.removeItem('lastLogin');
    showToast("Cache cleared successfully", false);
    setTimeout(function () {
        window.location.reload();
    }, 1500);
}

function createBackup() {
    showToast("Creating backup... This feature will be available soon", false);
}

function restoreBackup() {
    showToast("Restore backup... This feature will be available soon", false);
}

// ========================================
// PREFERENCES
// ========================================

function loadPreferences() {
    var darkMode = localStorage.getItem('darkMode') === 'true';
    var compactView = localStorage.getItem('compactView') === 'true';
    var language = localStorage.getItem('language') || 'en';
    var dateFormat = localStorage.getItem('dateFormat') || 'us';

    var darkModeToggle = document.getElementById('darkModeToggle');
    var compactViewToggle = document.getElementById('compactViewToggle');
    var languageSelect = document.getElementById('languageSelect');
    var dateFormatSelect = document.getElementById('dateFormatSelect');

    if (darkModeToggle) darkModeToggle.checked = darkMode;
    if (compactViewToggle) compactViewToggle.checked = compactView;
    if (languageSelect) languageSelect.value = language;
    if (dateFormatSelect) dateFormatSelect.value = dateFormat;

    if (darkModeToggle) {
        darkModeToggle.addEventListener('change', function () {
            localStorage.setItem('darkMode', this.checked);
            if (this.checked) {
                document.body.classList.add('dark-mode');
            } else {
                document.body.classList.remove('dark-mode');
            }
            showToast("Theme preference saved", false);
        });
    }

    if (compactViewToggle) {
        compactViewToggle.addEventListener('change', function () {
            localStorage.setItem('compactView', this.checked);
            showToast("View preference saved. Refresh to apply.", false);
        });
    }

    if (languageSelect) {
        languageSelect.addEventListener('change', function () {
            localStorage.setItem('language', this.value);
            showToast("Language preference saved. Refresh to apply.", false);
        });
    }

    if (dateFormatSelect) {
        dateFormatSelect.addEventListener('change', function () {
            localStorage.setItem('dateFormat', this.value);
            showToast("Date format saved", false);
        });
    }
}

// ========================================
// NOTIFICATION PREFERENCES
// ========================================

function loadNotificationPrefs() {
    var emailNotif = localStorage.getItem('emailNotif') !== 'false';
    var pushNotif = localStorage.getItem('pushNotif') !== 'false';
    var requestAlerts = localStorage.getItem('requestAlerts') !== 'false';
    var inventoryAlerts = localStorage.getItem('inventoryAlerts') !== 'false';

    var emailToggle = document.getElementById('emailNotifToggle');
    var pushToggle = document.getElementById('pushNotifToggle');
    var requestToggle = document.getElementById('requestAlertsToggle');
    var inventoryToggle = document.getElementById('inventoryAlertsToggle');

    if (emailToggle) emailToggle.checked = emailNotif;
    if (pushToggle) pushToggle.checked = pushNotif;
    if (requestToggle) requestToggle.checked = requestAlerts;
    if (inventoryToggle) inventoryToggle.checked = inventoryAlerts;

    var toggles = [emailToggle, pushToggle, requestToggle, inventoryToggle];
    for (var i = 0; i < toggles.length; i++) {
        if (toggles[i]) {
            toggles[i].addEventListener('change', function () {
                localStorage.setItem(this.id, this.checked);
                showToast("Notification preference saved", false);
            });
        }
    }
}

// ========================================
// LOGOUT
// ========================================

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('lastLogin');
    window.location.href = 'index.html';
}

// ========================================
// INITIALIZE
// ========================================

document.addEventListener('DOMContentLoaded', function () {
    console.log("Settings page loaded");
    loadUserData();
    updateSidebarBadges();
    initTabs();
    loadPreferences();
    loadNotificationPrefs();
    clearPasswordFields();
});