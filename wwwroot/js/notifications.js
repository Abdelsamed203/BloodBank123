// ========================================
// NOTIFICATIONS PAGE SCRIPT
// ========================================

const NOTIFICATION_API = "/api/Notification";
const DONOR_API = "/api/Donor";
const REQUEST_API = "/api/Request";

let allNotifications = [];
let currentFilter = "all";
let currentDetailNotification = null;
let badgeInterval = null;
let socket = null;
let reconnectAttempts = 0;
const maxReconnectAttempts = 5;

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

function formatTimeAgo(dateString) {
    if (!dateString) return 'Just now';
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

function formatDateTime(dateString) {
    if (!dateString) return '-';
    var date = new Date(dateString);
    return date.toLocaleString();
}

function escapeHtml(text) {
    if (!text) return '';
    var div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// WEBSOCKET REAL-TIME NOTIFICATIONS
// ========================================

function connectWebSocket() {
    var token = getToken();
    if (!token) {
        console.log("No token, skipping WebSocket connection");
        return;
    }

    var wsUrl = "wss://localhost:7074/ws?token=" + token;

    try {
        socket = new WebSocket(wsUrl);

        socket.onopen = function () {
            console.log("🔌 WebSocket connected");
            reconnectAttempts = 0;
        };

        socket.onmessage = function (event) {
            try {
                var notification = JSON.parse(event.data);
                console.log("📨 New notification:", notification);

                addNotificationToStorage(notification);
                loadNotifications();
                updateNotificationBadge();
                updateSidebarBadges();
                showToast(notification.title + ": " + notification.message, false);
            } catch (e) {
                console.error("Error parsing notification:", e);
            }
        };

        socket.onerror = function (error) {
            console.error("WebSocket error:", error);
        };

        socket.onclose = function () {
            console.log("🔌 WebSocket disconnected");
            attemptReconnect();
        };
    } catch (e) {
        console.error("Failed to create WebSocket:", e);
    }
}

function attemptReconnect() {
    if (reconnectAttempts < maxReconnectAttempts) {
        reconnectAttempts++;
        console.log("Attempting to reconnect (" + reconnectAttempts + "/" + maxReconnectAttempts + ")...");
        setTimeout(connectWebSocket, 3000);
    }
}

function disconnectWebSocket() {
    if (socket) {
        socket.close();
        socket = null;
    }
}

function addNotificationToStorage(notification) {
    var activities = JSON.parse(localStorage.getItem('bbms_activities') || '[]');
    activities.unshift({
        id: Date.now(),
        userName: notification.userName || "System",
        action: notification.type?.toUpperCase() || "INFO",
        details: notification.message,
        timestamp: new Date().toISOString()
    });

    while (activities.length > 500) {
        activities.pop();
    }
    localStorage.setItem('bbms_activities', JSON.stringify(activities));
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
// LOAD NOTIFICATIONS
// ========================================

async function loadNotifications() {
    try {
        var response = await fetch(NOTIFICATION_API, {
            headers: authHeaders()
        });

        if (response.ok) {
            allNotifications = await response.json();
            console.log("Loaded " + allNotifications.length + " notifications");
            updateStats();
            renderNotifications();
        } else {
            showToast("Failed to load notifications", true);
        }
    } catch (error) {
        console.error("Error loading notifications:", error);
        showToast("Connection error", true);
    }
}

function updateStats() {
    var total = allNotifications.length;
    var unread = 0;
    for (var i = 0; i < allNotifications.length; i++) {
        if (!allNotifications[i].isRead) unread++;
    }
    var read = total - unread;

    var totalEl = document.getElementById('totalCount');
    var unreadEl = document.getElementById('unreadCount');
    var readEl = document.getElementById('readCount');
    var notifBadge = document.getElementById('notifBadge');

    if (totalEl) totalEl.innerText = total;
    if (unreadEl) unreadEl.innerText = unread;
    if (readEl) readEl.innerText = read;
    if (notifBadge) {
        if (unread > 0) {
            notifBadge.innerText = unread;
            notifBadge.style.display = 'inline-block';
        } else {
            notifBadge.innerText = '0';
            notifBadge.style.display = 'none';
        }
    }
}

function renderNotifications() {
    var filtered = [];

    for (var i = 0; i < allNotifications.length; i++) {
        var n = allNotifications[i];
        if (currentFilter === 'unread' && n.isRead) continue;
        if (currentFilter === 'read' && !n.isRead) continue;
        if (currentFilter !== 'all' && currentFilter !== 'unread' && currentFilter !== 'read' && n.type !== currentFilter) continue;
        filtered.push(n);
    }

    var container = document.getElementById('notificationsList');
    if (!container) return;

    if (filtered.length === 0) {
        container.innerHTML = '<div class="empty-notifications"><i class="fa-regular fa-bell-slash"></i><h3>No Notifications</h3><p>You\'re all caught up!</p></div>';
        return;
    }

    var html = '';
    for (var i = 0; i < filtered.length; i++) {
        var n = filtered[i];
        var iconClass = n.type === 'success' ? 'success' : (n.type === 'warning' ? 'warning' : 'info');
        var icon = getTypeIcon(n.type);

        html += '<div class="notification-item ' + (!n.isRead ? 'unread' : '') + '" data-id="' + n.id + '" onclick="showNotificationDetail(' + n.id + ')">';
        html += '<div class="notif-icon ' + iconClass + '"><i class="fa-solid ' + icon + '"></i></div>';
        html += '<div class="notif-content">';
        html += '<div class="notif-title">' + escapeHtml(n.title);
        if (!n.isRead) html += '<span class="notif-badge">New</span>';
        html += '</div>';
        html += '<div class="notif-message">' + escapeHtml(n.message) + '</div>';
        html += '<div class="notif-time"><i class="fa-regular fa-clock"></i> ' + formatTimeAgo(n.createdAt) + '</div>';
        html += '</div>';
        html += '<div class="notif-actions" onclick="event.stopPropagation()">';
        if (!n.isRead) {
            html += '<button class="notif-action-btn mark-read" onclick="markAsRead(' + n.id + ')" title="Mark as read"><i class="fa-regular fa-envelope-open"></i></button>';
        }
        html += '<button class="notif-action-btn delete" onclick="deleteNotification(' + n.id + ')" title="Delete"><i class="fa-regular fa-trash-can"></i></button>';
        html += '</div></div>';
    }
    container.innerHTML = html;
}

function getTypeIcon(type) {
    switch (type) {
        case 'success': return 'fa-circle-check';
        case 'warning': return 'fa-triangle-exclamation';
        case 'danger': return 'fa-circle-exclamation';
        default: return 'fa-circle-info';
    }
}

// ========================================
// NOTIFICATION ACTIONS
// ========================================

async function markAsRead(id) {
    try {
        var response = await fetch(NOTIFICATION_API + '/' + id + '/mark-read', {
            method: 'PUT',
            headers: authHeaders()
        });

        if (response.ok) {
            await loadNotifications();
            showToast("Notification marked as read", false);
        } else {
            showToast("Failed to mark as read", true);
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("Connection error", true);
    }
}

async function markAllAsRead() {
    try {
        var response = await fetch(NOTIFICATION_API + '/mark-all-read', {
            method: 'PUT',
            headers: authHeaders()
        });

        if (response.ok) {
            await loadNotifications();
            showToast("All notifications marked as read", false);
        } else {
            showToast("Failed to mark all as read", true);
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("Connection error", true);
    }
}

async function deleteNotification(id) {
    try {
        var response = await fetch(NOTIFICATION_API + '/' + id, {
            method: 'DELETE',
            headers: authHeaders()
        });

        if (response.ok) {
            await loadNotifications();
            showToast("Notification deleted", false);
        } else {
            showToast("Failed to delete notification", true);
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("Connection error", true);
    }
}

async function deleteAllNotifications() {
    try {
        var response = await fetch(NOTIFICATION_API + '/all', {
            method: 'DELETE',
            headers: authHeaders()
        });

        if (response.ok) {
            closeModal();
            await loadNotifications();
            showToast("All notifications deleted", false);
        } else {
            showToast("Failed to delete all notifications", true);
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// NOTIFICATION DETAIL MODAL
// ========================================

function extractBloodTypeFromMessage(message) {
    var match = message.match(/Type:\s*([A-Z][+-])/i);
    if (match) return match[1];
    match = message.match(/blood type\s*([A-Z][+-])/i);
    if (match) return match[1];
    return null;
}

function extractQuantityFromMessage(message) {
    var match = message.match(/Quantity:\s*(\d+)/i);
    if (match) return match[1];
    match = message.match(/(\d+)\s*units/i);
    if (match) return match[1];
    return null;
}

function extractHospitalFromMessage(message) {
    var match = message.match(/from\s+([^-]+?)(?:\s*-|$)/i);
    if (match && match[1].trim()) return match[1].trim();
    return null;
}

function extractPatientFromMessage(message) {
    var match = message.match(/Patient:\s*([^,]+)/i);
    if (match) return match[1];
    return null;
}

function getBloodTypeClass(bloodType) {
    if (!bloodType) return '';
    var type = bloodType.replace('+', 'plus').replace('-', 'minus');
    return 'blood-' + type;
}

function showNotificationDetail(id) {
    var notification = null;
    for (var i = 0; i < allNotifications.length; i++) {
        if (allNotifications[i].id === id) {
            notification = allNotifications[i];
            break;
        }
    }

    if (!notification) return;

    currentDetailNotification = notification;
    var detailBody = document.getElementById('detailBody');
    if (!detailBody) return;

    var iconClass = notification.type === 'success' ? 'success' : (notification.type === 'warning' ? 'warning' : 'info');
    var icon = notification.type === 'success' ? 'fa-circle-check' : (notification.type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-info');

    var bloodType = extractBloodTypeFromMessage(notification.message);
    var quantity = extractQuantityFromMessage(notification.message);
    var hospital = extractHospitalFromMessage(notification.message);
    var patient = extractPatientFromMessage(notification.message);

    var bloodTypeHtml = '';
    if (bloodType) {
        var bloodClass = getBloodTypeClass(bloodType);
        bloodTypeHtml = '<div class="detail-info-item">' +
            '<span class="info-label">Blood Type</span>' +
            '<span class="info-value blood-type ' + bloodClass + '">' + escapeHtml(bloodType) + '</span>' +
            '</div>';
    }

    var quantityHtml = '';
    if (quantity) {
        quantityHtml = '<div class="detail-info-item">' +
            '<span class="info-label">Quantity</span>' +
            '<span class="info-value">' + escapeHtml(quantity) + ' <span style="font-size:12px;">units</span></span>' +
            '</div>';
    }

    var hospitalHtml = '';
    if (hospital) {
        hospitalHtml = '<div class="detail-info-item">' +
            '<span class="info-label">Hospital</span>' +
            '<span class="info-value">' + escapeHtml(hospital) + '</span>' +
            '</div>';
    }

    var patientHtml = '';
    if (patient) {
        patientHtml = '<div class="detail-info-item">' +
            '<span class="info-label">Patient</span>' +
            '<span class="info-value">' + escapeHtml(patient) + '</span>' +
            '</div>';
    }

    var statusBadge = notification.isRead ?
        '<span class="detail-badge read"><i class="fa-regular fa-envelope-open"></i> Read</span>' :
        '<span class="detail-badge unread"><i class="fa-regular fa-envelope"></i> Unread</span>';

    var html = '<div class="detail-content">' +
        '<div class="detail-icon">' +
        '<div class="notif-icon ' + iconClass + '">' +
        '<i class="fa-solid ' + icon + '"></i>' +
        '</div>' +
        '</div>' +
        '<div class="detail-title">' +
        '<h4>' + escapeHtml(notification.title) + '</h4>' +
        statusBadge +
        '</div>' +
        '<div class="detail-info-grid">' +
        patientHtml +
        bloodTypeHtml +
        quantityHtml +
        hospitalHtml +
        '</div>' +
        '<div class="detail-message">' +
        '<p>' + escapeHtml(notification.message) + '</p>' +
        '</div>' +
        '<div class="detail-footer">' +
        '<span><i class="fa-regular fa-clock"></i> ' + formatTimeAgo(notification.createdAt) + '</span>' +
        '<span><i class="fa-regular fa-circle-' + (notification.isRead ? 'check' : 'dot-circle') + '"></i> ' + (notification.isRead ? 'Read' : 'Unread') + '</span>' +
        '</div>' +
        '</div>';

    detailBody.innerHTML = html;

    var detailModal = document.getElementById('detailModal');
    if (detailModal) detailModal.classList.add('show');

    if (!notification.isRead) {
        markAsRead(notification.id);
    }
}

function closeDetailModal() {
    var detailModal = document.getElementById('detailModal');
    if (detailModal) detailModal.classList.remove('show');
    currentDetailNotification = null;
}

function goToLink() {
    if (currentDetailNotification) {
        var title = currentDetailNotification.title.toLowerCase();
        if (title.includes('donor')) {
            window.location.href = 'donors.html';
        } else if (title.includes('request') || title.includes('blood')) {
            window.location.href = 'requests.html';
        } else if (title.includes('inventory') || title.includes('stock')) {
            window.location.href = 'inventory.html';
        } else {
            window.location.href = 'dashboard.html';
        }
    }
    closeDetailModal();
}

// ========================================
// MODAL CONTROLS
// ========================================

function openDeleteModal() {
    var deleteModal = document.getElementById('deleteModal');
    if (deleteModal) deleteModal.classList.add('show');
}

function closeModal() {
    var deleteModal = document.getElementById('deleteModal');
    if (deleteModal) deleteModal.classList.remove('show');
}

// ========================================
// FILTER INIT
// ========================================

function initFilters() {
    var buttons = document.querySelectorAll('.filter-btn');
    for (var i = 0; i < buttons.length; i++) {
        buttons[i].addEventListener('click', function () {
            var btns = document.querySelectorAll('.filter-btn');
            for (var j = 0; j < btns.length; j++) {
                btns[j].classList.remove('active');
            }
            this.classList.add('active');
            currentFilter = this.getAttribute('data-filter');
            renderNotifications();
        });
    }
}

// ========================================
// AUTO REFRESH
// ========================================

function startAutoRefresh() {
    if (badgeInterval) clearInterval(badgeInterval);
    badgeInterval = setInterval(function () {
        loadNotifications();
        updateSidebarBadges();
    }, 30000);
}

// ========================================
// LOAD USER DATA
// ========================================

function loadUserData() {
    var savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            var user = JSON.parse(savedUser);
            var userName = document.getElementById('userName');
            var userEmail = document.getElementById('userEmail');
            var userAvatar = document.getElementById('userAvatar');

            if (userName) userName.innerText = user.name || 'Admin';
            if (userEmail) userEmail.innerText = user.email || 'admin@bbms.com';
            if (userAvatar) userAvatar.innerText = (user.name || 'A').charAt(0).toUpperCase();
        } catch (e) { }
    }
}

// ========================================
// LOGOUT
// ========================================

function logout() {
    disconnectWebSocket();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// ========================================
// INITIALIZE
// ========================================

document.addEventListener('DOMContentLoaded', function () {
    console.log("Notifications page loaded");
    loadUserData();
    loadNotifications();
    updateSidebarBadges();
    initFilters();
    startAutoRefresh();
    connectWebSocket();

    var confirmBtn = document.getElementById('confirmDeleteBtn');
    if (confirmBtn) {
        confirmBtn.onclick = deleteAllNotifications;
    }
});