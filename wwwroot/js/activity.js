// ========================================
// ACTIVITY LOG PAGE SCRIPT
// ========================================

const ACTIVITY_STORAGE_KEY = "bbms_activities";
const DONOR_API = "https://localhost:7074/api/Donor";
const REQUEST_API = "https://localhost:7074/api/Request";
const NOTIFICATION_API = "https://localhost:7074/api/Notification";

let allActivities = [];
let currentPage = 1;
const itemsPerPage = 10;

// ========================================
// HELPER FUNCTIONS
// ========================================

function getToken() {
    return localStorage.getItem('token');
}

function showToast(message, isError) {
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<i class="fa-solid ' + (isError ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function formatTimeAgo(dateString) {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return minutes + ' minute' + (minutes > 1 ? 's' : '') + ' ago';
    if (hours < 24) return hours + ' hour' + (hours > 1 ? 's' : '') + ' ago';
    return days + ' day' + (days > 1 ? 's' : '') + ' ago';
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString();
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// ACTIVITY LOG FUNCTIONS
// ========================================

function getActivityIcon(action) {
    const icons = {
        'CREATE': 'fa-plus-circle',
        'UPDATE': 'fa-pen',
        'DELETE': 'fa-trash-alt',
        'LOGIN': 'fa-sign-in-alt',
        'LOGOUT': 'fa-sign-out-alt',
        'PAGE_VIEW': 'fa-eye',
        'STOCK_ALERT': 'fa-exclamation-triangle'
    };
    return icons[action] || 'fa-info-circle';
}

function logActivity(action, details, itemType, itemName) {
    const user = JSON.parse(localStorage.getItem('user') || '{"name":"Admin","id":1}');
    const activity = {
        id: Date.now(),
        userId: user.id,
        userName: user.name,
        action: action,
        itemType: itemType || null,
        itemName: itemName || null,
        details: details,
        timestamp: new Date().toISOString(),
        ipAddress: "client"
    };

    let activities = JSON.parse(localStorage.getItem(ACTIVITY_STORAGE_KEY) || '[]');
    activities.unshift(activity);

    while (activities.length > 500) {
        activities.pop();
    }

    localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(activities));
    allActivities = activities;
    return activity;
}

function clearAllActivities() {
    if (confirm('Are you sure you want to delete all activity logs? This action cannot be undone.')) {
        localStorage.setItem(ACTIVITY_STORAGE_KEY, '[]');
        allActivities = [];
        loadActivities();
        showToast("All activities cleared", false);
    }
}

function loadActivities() {
    const saved = localStorage.getItem(ACTIVITY_STORAGE_KEY);

    if (saved && JSON.parse(saved).length > 0) {
        allActivities = JSON.parse(saved);
    } else {
        // Generate sample activities if empty
        allActivities = generateSampleActivities();
        localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(allActivities));
    }

    renderActivities();
}

function generateSampleActivities() {
    const activities = [];
    const now = new Date();
    const user = JSON.parse(localStorage.getItem('user') || '{"name":"Admin","id":1}');
    const userName = user.name || "Admin";

    // Sample activities
    activities.push({
        id: 1,
        userId: 1,
        userName: userName,
        action: "LOGIN",
        details: "User logged in successfully",
        timestamp: new Date(now - 1000 * 60 * 5).toISOString()
    });

    activities.push({
        id: 2,
        userId: 1,
        userName: userName,
        action: "PAGE_VIEW",
        details: "Viewed Dashboard page",
        timestamp: new Date(now - 1000 * 60 * 10).toISOString()
    });

    activities.push({
        id: 3,
        userId: 1,
        userName: userName,
        action: "CREATE",
        itemType: "Donor",
        itemName: "Ahmed Mohamed",
        details: "Created new donor: Ahmed Mohamed (Blood Type: A+)",
        timestamp: new Date(now - 1000 * 60 * 30).toISOString()
    });

    activities.push({
        id: 4,
        userId: 1,
        userName: userName,
        action: "PAGE_VIEW",
        details: "Viewed Donors page",
        timestamp: new Date(now - 1000 * 60 * 35).toISOString()
    });

    activities.push({
        id: 5,
        userId: 1,
        userName: userName,
        action: "CREATE",
        itemType: "Request",
        itemName: "Blood Request #1",
        details: "Created new blood request for O+ (2 units) from Al Salam Hospital",
        timestamp: new Date(now - 1000 * 60 * 60).toISOString()
    });

    activities.push({
        id: 6,
        userId: 1,
        userName: userName,
        action: "UPDATE",
        itemType: "Inventory",
        itemName: "Blood Type A+",
        details: "Updated A+ quantity from 45 to 50 units",
        timestamp: new Date(now - 1000 * 60 * 60 * 2).toISOString()
    });

    activities.push({
        id: 7,
        userId: 1,
        userName: userName,
        action: "PAGE_VIEW",
        details: "Viewed Inventory page",
        timestamp: new Date(now - 1000 * 60 * 60 * 2.5).toISOString()
    });

    activities.push({
        id: 8,
        userId: 1,
        userName: userName,
        action: "STOCK_ALERT",
        details: "Low stock alert: B- (8 units remaining)",
        timestamp: new Date(now - 1000 * 60 * 60 * 3).toISOString()
    });

    activities.push({
        id: 9,
        userId: 1,
        userName: userName,
        action: "UPDATE",
        itemType: "Request",
        itemName: "Blood Request #1",
        details: "Processed blood request #1 - Status changed to Approved",
        timestamp: new Date(now - 1000 * 60 * 60 * 4).toISOString()
    });

    activities.push({
        id: 10,
        userId: 1,
        userName: userName,
        action: "LOGOUT",
        details: "User logged out",
        timestamp: new Date(now - 1000 * 60 * 60 * 5).toISOString()
    });

    return activities;
}

// ========================================
// FILTER AND RENDER
// ========================================

function getFilteredActivities() {
    const search = document.getElementById('searchActivity')?.value.toLowerCase() || '';
    const actionFilter = document.getElementById('actionFilter')?.value || '';
    const userFilter = document.getElementById('userFilter')?.value || '';
    const dateFilter = document.getElementById('dateFilter')?.value || '';

    let filtered = [...allActivities];

    if (search) {
        filtered = filtered.filter(a =>
            (a.details || '').toLowerCase().includes(search) ||
            (a.userName || '').toLowerCase().includes(search) ||
            (a.itemName || '').toLowerCase().includes(search)
        );
    }

    if (actionFilter) {
        filtered = filtered.filter(a => a.action === actionFilter);
    }

    if (userFilter) {
        filtered = filtered.filter(a => a.userName === userFilter);
    }

    if (dateFilter) {
        filtered = filtered.filter(a => a.timestamp.startsWith(dateFilter));
    }

    return filtered;
}

function renderActivities() {
    const filtered = getFilteredActivities();
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const pageData = filtered.slice(start, start + itemsPerPage);

    // Update stats
    const uniqueUsers = [...new Set(allActivities.map(a => a.userName))].length;
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayActivities = allActivities.filter(a => a.timestamp.startsWith(todayStr)).length;

    const totalEl = document.getElementById('totalActivities');
    const todayEl = document.getElementById('todayActivities');
    const uniqueEl = document.getElementById('uniqueUsers');

    if (totalEl) totalEl.innerText = allActivities.length;
    if (todayEl) todayEl.innerText = todayActivities;
    if (uniqueEl) uniqueEl.innerText = uniqueUsers;

    // Update user filter dropdown
    const userFilter = document.getElementById('userFilter');
    if (userFilter && userFilter.options.length <= 1) {
        const users = [...new Set(allActivities.map(a => a.userName))];
        users.forEach(user => {
            const option = document.createElement('option');
            option.value = user;
            option.textContent = user;
            userFilter.appendChild(option);
        });
    }

    // Render activities
    const container = document.getElementById('activityContainer');
    if (!container) return;

    if (pageData.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-clock"></i>
                <h3>No Activities Found</h3>
                <p>No activity logs match your filters</p>
            </div>
        `;
        const pagination = document.getElementById('pagination');
        if (pagination) pagination.innerHTML = '';
        return;
    }

    let html = '';
    for (let i = 0; i < pageData.length; i++) {
        const a = pageData[i];
        const iconClass = getActivityIcon(a.action);

        html += `
            <div class="activity-item">
                <div class="activity-icon ${a.action}">
                    <i class="fa-solid ${iconClass}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-header">
                        <span class="activity-user">${escapeHtml(a.userName)}</span>
                        <span class="activity-action ${a.action}">${a.action}</span>
                    </div>
                    <div class="activity-details">
                        ${escapeHtml(a.details)}
                        ${a.itemType ? `<br><small>Item: ${escapeHtml(a.itemType)} - ${escapeHtml(a.itemName || '')}</small>` : ''}
                    </div>
                    <div class="activity-time">
                        <i class="fa-regular fa-clock"></i> ${formatTimeAgo(a.timestamp)}
                        <span style="font-size: 10px;">(${formatDateTime(a.timestamp)})</span>
                    </div>
                </div>
            </div>
        `;
    }
    container.innerHTML = html;

    // Pagination
    const pagination = document.getElementById('pagination');
    if (pagination) {
        let pagHtml = '';
        for (let i = 1; i <= totalPages; i++) {
            pagHtml += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
        }
        pagination.innerHTML = pagHtml;
    }
}

function goToPage(page) {
    currentPage = page;
    renderActivities();
}

function filterActivities() {
    currentPage = 1;
    renderActivities();
}

function refreshActivityLog() {
    loadActivities();
    showToast("Activity log refreshed", false);
}

function clearActivityLog() {
    clearAllActivities();
}

// ========================================
// UPDATE SIDEBAR BADGES
// ========================================

async function updateSidebarBadges() {
    try {
        const donorsRes = await fetch(DONOR_API);
        if (donorsRes.ok) {
            const donors = await donorsRes.json();
            const donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = donors.length;
        }

        const requestsRes = await fetch(REQUEST_API);
        if (requestsRes.ok) {
            const requests = await requestsRes.json();
            const pending = requests.filter(r => r.status === "Pending").length;
            const requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pending;
        }

        const notifRes = await fetch(NOTIFICATION_API + '/unread');
        if (notifRes.ok) {
            const unread = await notifRes.json();
            const notifBadge = document.getElementById('notifBadge');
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
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const user = JSON.parse(savedUser);
            const userName = document.getElementById('userName');
            const userEmail = document.getElementById('userEmail');
            const userAvatar = document.getElementById('userAvatar');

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
    logActivity('LOGOUT', 'User logged out', null, null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// ========================================
// INITIALIZE
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    console.log("Activity Log page loaded");
    loadUserData();
    updateSidebarBadges();
    loadActivities();

    // Log page view
    logActivity('PAGE_VIEW', 'Viewed Activity Log page', null, null);
});