// ========================================
// PROFILE PAGE SCRIPT - COMPLETE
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

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    var date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function formatDateTime(dateString) {
    if (!dateString) return 'Not available';
    var date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatTimeAgo(dateString) {
    if (!dateString) return 'Not available';
    var date = new Date(dateString);
    var now = new Date();
    var diff = now - date;
    var minutes = Math.floor(diff / 60000);
    var hours = Math.floor(diff / 3600000);
    var days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return minutes + ' minute' + (minutes > 1 ? 's' : '') + ' ago';
    if (hours < 24) return hours + ' hour' + (hours > 1 ? 's' : '') + ' ago';
    return days + ' day' + (days > 1 ? 's' : '') + ' ago';
}

function escapeHtml(text) {
    if (!text) return '';
    var div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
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
// PROFILE PICTURE UPLOAD
// ========================================

async function uploadAvatar() {
    var fileInput = document.getElementById('avatarUpload');
    var file = fileInput.files[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
        showToast("Please select an image file", true);
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        showToast("File size must be less than 2MB", true);
        return;
    }

    var formData = new FormData();
    formData.append('avatar', file);

    try {
        var response = await fetch('/api/Auth/avatar', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + getToken()
            },
            body: formData
        });

        if (response.ok) {
            var result = await response.json();
            var avatarUrl = result.avatarUrl;
            localStorage.setItem('avatar', avatarUrl);

            var avatarElements = document.querySelectorAll('.avatar, .profile-avatar-large');
            for (var i = 0; i < avatarElements.length; i++) {
                var el = avatarElements[i];
                if (el.tagName === 'IMG') {
                    el.src = avatarUrl;
                } else {
                    el.style.backgroundImage = 'url(' + avatarUrl + ')';
                    el.style.backgroundSize = 'cover';
                    el.style.backgroundPosition = 'center';
                    el.innerText = '';
                }
            }

            showToast("Profile picture updated successfully", false);
        } else {
            showToast("Failed to upload image", true);
        }
    } catch (error) {
        console.error("Error uploading avatar:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// LOAD USER PROFILE
// ========================================

function loadProfileFromLocalStorage() {
    var savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            var user = JSON.parse(savedUser);
            console.log("User from localStorage:", user);

            var profileName = document.getElementById('profileName');
            var profileEmail = document.getElementById('profileEmail');
            var profileRole = document.getElementById('profileRole');
            var profileCreatedAt = document.getElementById('profileCreatedAt');
            var memberSince = document.getElementById('memberSince');
            var userName = document.getElementById('userName');
            var userEmail = document.getElementById('userEmail');
            var userAvatar = document.getElementById('userAvatar');
            var profileAvatar = document.getElementById('profileAvatarLarge');
            var userRole = document.getElementById('userRole');

            if (profileName) profileName.innerText = user.name || 'Admin';
            if (profileEmail) profileEmail.innerText = user.email || 'admin@bbms.com';
            if (profileRole) profileRole.innerText = user.role || 'Admin';
            if (profileCreatedAt) profileCreatedAt.innerText = formatDate(user.createdAt) || 'N/A';
            if (memberSince) memberSince.innerText = formatDate(user.createdAt) || 'N/A';
            if (userName) userName.innerText = user.name || 'Admin';
            if (userEmail) userEmail.innerText = user.email || 'admin@bbms.com';
            if (userRole) userRole.innerText = user.role || 'Admin';

            var firstLetter = (user.name || 'A').charAt(0).toUpperCase();
            if (userAvatar) userAvatar.innerText = firstLetter;
            if (profileAvatar) profileAvatar.innerText = firstLetter;

            var savedAvatar = localStorage.getItem('avatar');
            if (savedAvatar) {
                if (profileAvatar) {
                    profileAvatar.style.backgroundImage = 'url(' + savedAvatar + ')';
                    profileAvatar.style.backgroundSize = 'cover';
                    profileAvatar.style.backgroundPosition = 'center';
                    profileAvatar.innerText = '';
                }
                if (userAvatar) {
                    userAvatar.style.backgroundImage = 'url(' + savedAvatar + ')';
                    userAvatar.style.backgroundSize = 'cover';
                    userAvatar.style.backgroundPosition = 'center';
                    userAvatar.innerText = '';
                }
            }

            return true;
        } catch (e) {
            console.error("Error parsing user data:", e);
        }
    }
    return false;
}

async function loadProfile() {
    var hasLocalData = loadProfileFromLocalStorage();

    if (!hasLocalData) {
        var profileName = document.getElementById('profileName');
        var profileEmail = document.getElementById('profileEmail');
        if (profileName) profileName.innerText = 'Loading...';
        if (profileEmail) profileEmail.innerText = 'Loading...';
    }

    try {
        var token = getToken();
        if (!token) {
            window.location.href = 'index.html';
            return;
        }

        var response = await fetch(USER_API, {
            method: 'GET',
            headers: authHeaders()
        });

        if (response.ok) {
            var user = await response.json();
            console.log("Profile data from API:", user);

            var profileName = document.getElementById('profileName');
            var profileEmail = document.getElementById('profileEmail');
            var profileRole = document.getElementById('profileRole');
            var profileCreatedAt = document.getElementById('profileCreatedAt');
            var memberSince = document.getElementById('memberSince');
            var userName = document.getElementById('userName');
            var userEmail = document.getElementById('userEmail');
            var userAvatar = document.getElementById('userAvatar');
            var profileAvatar = document.getElementById('profileAvatarLarge');
            var userRole = document.getElementById('userRole');

            if (profileName) profileName.innerText = user.name || user.fullName || 'Admin';
            if (profileEmail) profileEmail.innerText = user.email || 'admin@bbms.com';
            if (profileRole) profileRole.innerText = user.role || 'Admin';
            if (profileCreatedAt) profileCreatedAt.innerText = formatDate(user.createdAt);
            if (memberSince) memberSince.innerText = formatDate(user.createdAt);
            if (userName) userName.innerText = user.name || user.fullName || 'Admin';
            if (userEmail) userEmail.innerText = user.email || 'admin@bbms.com';
            if (userRole) userRole.innerText = user.role || 'Admin';

            var firstLetter = (user.name || user.fullName || 'A').charAt(0).toUpperCase();
            if (userAvatar) userAvatar.innerText = firstLetter;
            if (profileAvatar) profileAvatar.innerText = firstLetter;

            // Update Last Login
            var lastLoginEl = document.getElementById('lastLogin');
            var lastLoginInfoEl = document.getElementById('profileLastLogin');

            if (user.lastLoginAt) {
                var lastLoginFormatted = formatDateTime(user.lastLoginAt);
                var lastLoginAgo = formatTimeAgo(user.lastLoginAt);
                if (lastLoginEl) lastLoginEl.innerText = lastLoginAgo;
                if (lastLoginInfoEl) lastLoginInfoEl.innerText = lastLoginFormatted;
                localStorage.setItem('lastLogin', user.lastLoginAt);
            } else {
                if (lastLoginEl) lastLoginEl.innerText = 'First login';
                if (lastLoginInfoEl) lastLoginInfoEl.innerText = 'First login ever';
            }

            localStorage.setItem('user', JSON.stringify(user));

        } else if (response.status === 401) {
            window.location.href = 'index.html';
            return;
        } else {
            console.log("API failed, using localStorage data");
            if (!hasLocalData) {
                showToast("Failed to load profile from server", true);
            }
        }
    } catch (error) {
        console.error("Error loading profile:", error);
        if (!hasLocalData) {
            showToast("Connection error, using cached data", true);
        }
    }

    await loadUserStats();
    await loadRecentActivity();
    await updateSidebarBadges();
}

// ========================================
// LOAD USER STATS
// ========================================

async function loadUserStats() {
    try {
        var donorsRes = await fetch(DONOR_API);
        if (donorsRes.ok) {
            var donors = await donorsRes.json();
            var totalDonations = 0;
            for (var i = 0; i < donors.length; i++) {
                totalDonations = totalDonations + (donors[i].donationsCount || 0);
            }
            var totalDonationsEl = document.getElementById('totalDonations');
            if (totalDonationsEl) totalDonationsEl.innerText = totalDonations;
        }

        var requestsRes = await fetch(REQUEST_API);
        if (requestsRes.ok) {
            var requests = await requestsRes.json();
            var totalRequestsEl = document.getElementById('totalRequests');
            if (totalRequestsEl) totalRequestsEl.innerText = requests.length;
        }

        var savedUser = localStorage.getItem('user');
        if (savedUser) {
            var user = JSON.parse(savedUser);
            var memberDate = user.createdAt || new Date().toISOString();
            var memberSinceEl = document.getElementById('memberSince');
            if (memberSinceEl) memberSinceEl.innerText = formatDate(memberDate);
        }

    } catch (error) {
        console.error("Error loading stats:", error);
        var totalDonationsEl = document.getElementById('totalDonations');
        var totalRequestsEl = document.getElementById('totalRequests');
        if (totalDonationsEl) totalDonationsEl.innerText = '0';
        if (totalRequestsEl) totalRequestsEl.innerText = '0';
    }
}

// ========================================
// LOAD RECENT ACTIVITY
// ========================================

async function loadRecentActivity() {
    var activityList = document.getElementById('activityList');
    if (!activityList) return;

    try {
        var notifRes = await fetch(NOTIFICATION_API);
        if (notifRes.ok) {
            var notifications = await notifRes.json();
            var recent = notifications.slice(0, 5);

            if (recent.length === 0) {
                activityList.innerHTML = '<div class="loading-state"><p>No recent activity</p></div>';
                return;
            }

            var html = '';
            for (var i = 0; i < recent.length; i++) {
                var n = recent[i];
                var iconClass = n.type === 'success' ? 'success' : (n.type === 'warning' ? 'warning' : 'info');
                var icon = n.type === 'success' ? 'fa-circle-check' : (n.type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-info');

                html = html + `
                    <div class="activity-item">
                        <div class="activity-icon ${iconClass}">
                            <i class="fa-solid ${icon}"></i>
                        </div>
                        <div class="activity-content">
                            <div class="activity-title">${escapeHtml(n.title)}</div>
                            <div class="activity-time">${formatTimeAgo(n.createdAt)}</div>
                        </div>
                    </div>
                `;
            }
            activityList.innerHTML = html;
        } else {
            activityList.innerHTML = '<div class="loading-state"><p>No recent activity</p></div>';
        }
    } catch (error) {
        console.error("Error loading activity:", error);
        activityList.innerHTML = '<div class="loading-state"><p>Unable to load activity</p></div>';
    }
}

// ========================================
// EDIT PROFILE
// ========================================

function openEditModal() {
    var nameEl = document.getElementById('profileName');
    var emailEl = document.getElementById('profileEmail');
    var editName = document.getElementById('editName');
    var editEmail = document.getElementById('editEmail');
    var editModal = document.getElementById('editModal');

    var name = nameEl ? nameEl.innerText : '';
    var email = emailEl ? emailEl.innerText : '';

    if (editName) editName.value = (name !== '-' && name !== 'Loading...') ? name : '';
    if (editEmail) editEmail.value = (email !== '-' && email !== 'Loading...') ? email : '';
    if (editModal) editModal.classList.add('show');
}

function closeEditModal() {
    var editModal = document.getElementById('editModal');
    if (editModal) editModal.classList.remove('show');
}

async function updateProfile() {
    var editName = document.getElementById('editName');
    var editEmail = document.getElementById('editEmail');

    var newName = editName ? editName.value : '';
    var newEmail = editEmail ? editEmail.value : '';

    if (!newName && !newEmail) {
        showToast("No changes to save", true);
        return;
    }

    try {
        var response = await fetch('/api/Auth/profile', {
            method: 'PUT',
            headers: authHeaders(),
            body: JSON.stringify({ name: newName, email: newEmail })
        });

        if (response.ok) {
            closeEditModal();
            loadProfile();
            updateSidebarBadges();
            showToast("Profile updated successfully", false);
        } else {
            showToast("Failed to update profile", true);
        }
    } catch (error) {
        console.error("Error updating profile:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// CHANGE PASSWORD
// ========================================

function openPasswordModal() {
    var passwordModal = document.getElementById('passwordModal');
    if (passwordModal) passwordModal.classList.add('show');
}

function closePasswordModal() {
    var passwordModal = document.getElementById('passwordModal');
    if (passwordModal) passwordModal.classList.remove('show');

    var currentPassword = document.getElementById('currentPassword');
    var newPassword = document.getElementById('newPassword');
    var confirmPassword = document.getElementById('confirmPassword');

    if (currentPassword) currentPassword.value = '';
    if (newPassword) newPassword.value = '';
    if (confirmPassword) confirmPassword.value = '';
}

async function changePassword() {
    var currentPassword = document.getElementById('currentPassword');
    var newPassword = document.getElementById('newPassword');
    var confirmPassword = document.getElementById('confirmPassword');

    var current = currentPassword ? currentPassword.value : '';
    var newPwd = newPassword ? newPassword.value : '';
    var confirm = confirmPassword ? confirmPassword.value : '';

    if (!current || !newPwd) {
        showToast("Please fill all fields", true);
        return;
    }

    if (newPwd !== confirm) {
        showToast("New passwords do not match", true);
        return;
    }

    if (newPwd.length < 6) {
        showToast("Password must be at least 6 characters", true);
        return;
    }

    try {
        var response = await fetch('/api/Auth/change-password', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ currentPassword: current, newPassword: newPwd })
        });

        if (response.ok) {
            closePasswordModal();
            showToast("Password changed successfully", false);
        } else {
            showToast("Failed to change password", true);
        }
    } catch (error) {
        console.error("Error changing password:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// LOGOUT
// ========================================

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('lastLogin');
    localStorage.removeItem('avatar');
    window.location.href = 'index.html';
}

// ========================================
// AUTO REFRESH
// ========================================

var refreshInterval = null;

function startAutoRefresh() {
    if (refreshInterval) clearInterval(refreshInterval);
    refreshInterval = setInterval(function () {
        updateSidebarBadges();
    }, 30000);
}

// ========================================
// INITIALIZE
// ========================================

document.addEventListener('DOMContentLoaded', function () {
    console.log("Profile page loaded");
    loadProfile();
    startAutoRefresh();
});