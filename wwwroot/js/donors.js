// ========================================
// API CONFIGURATION
// ========================================
const API_URL = "/api/Donor";
const NOTIFICATION_API = "/api/Notification";

// ========================================
// GLOBAL VARIABLES
// ========================================
let currentPage = 1;
let currentPageSize = 8;
let totalCount = 0;
let currentBloodFilter = "";
let currentStatusFilter = "";
let currentSearchTerm = "";
let editingId = null;
let badgeInterval = null;

// ========================================
// USER DATA FUNCTIONS
// ========================================

function loadUserData() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const userData = JSON.parse(savedUser);

            // Update user name in sidebar
            const userNameSpan = document.getElementById('userName');
            if (userNameSpan) {
                userNameSpan.innerText = userData.name || userData.fullName || "Admin";
            }

            // Update user email in sidebar
            const userEmailSpan = document.getElementById('userEmail');
            if (userEmailSpan && userData.email) {
                userEmailSpan.innerText = userData.email;
            }

            // Update avatar letter
            const avatar = document.querySelector('.avatar');
            if (avatar) {
                const name = userData.name || userData.fullName || "A";
                avatar.innerText = name.charAt(0).toUpperCase();
            }

            console.log("✅ User data loaded:", userData.name);
        } catch (e) {
            console.error("Error parsing user data:", e);
            setDefaultUserUI();
        }
    } else {
        setDefaultUserUI();
    }
}

function setDefaultUserUI() {
    const userNameSpan = document.getElementById('userName');
    const userEmailSpan = document.getElementById('userEmail');
    const avatar = document.querySelector('.avatar');

    if (userNameSpan) userNameSpan.innerText = "Admin";
    if (userEmailSpan) userEmailSpan.innerText = "admin@bbms.com";
    if (avatar) avatar.innerText = "A";
}

// ========================================
// NOTIFICATION BADGE FUNCTIONS
// ========================================

async function updateNotificationBadge() {
    try {
        const response = await fetch(NOTIFICATION_API + '/unread', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (response.ok) {
            const unreadNotifications = await response.json();
            const unreadCount = unreadNotifications.length;

            // Update sidebar badge
            const notifBadge = document.getElementById('notifBadge');
            if (notifBadge) {
                if (unreadCount > 0) {
                    notifBadge.innerText = unreadCount;
                    notifBadge.style.display = 'inline-block';
                } else {
                    notifBadge.innerText = '0';
                    notifBadge.style.display = 'none';
                }
            }

            // Update donors badge (optional - if exists in sidebar)
            const donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) {
                // This will be updated when donors load
            }

            console.log(`🔔 Unread notifications: ${unreadCount}`);
        }
    } catch (error) {
        console.error('Error fetching notification badge:', error);
    }
}

function startBadgeRefresh() {
    if (badgeInterval) clearInterval(badgeInterval);
    updateNotificationBadge();
    badgeInterval = setInterval(updateNotificationBadge, 10000);
}

// ========================================
// HELPER FUNCTIONS
// ========================================
function getToken() {
    return localStorage.getItem("token");
}

function authHeaders() {
    const token = getToken();
    return {
        'Authorization': token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json'
    };
}

function showToast(message, type) {
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.style.cssText = `
        position: fixed;
        bottom: 30px;
        left: 30px;
        background: ${type === 'success' ? '#1e1a3a' : '#ff2d6f'};
        backdrop-filter: blur(12px);
        padding: 12px 24px;
        border-radius: 50px;
        color: white;
        font-size: 14px;
        z-index: 2000;
        border: 1px solid rgba(168, 85, 247, 0.4);
        animation: slideIn 0.3s ease;
    `;
    toast.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 3000);
}

function showLoading() {
    const tbody = document.getElementById('donorsTableBody');
    if (tbody) {
        tbody.innerHTML = '<tr class="loading-row"><td colspan="7"><i class="fa-solid fa-spinner fa-spin"></i> Loading...<\/td><\/tr>';
    }
}

// ========================================
// LOAD DONORS
// ========================================
async function loadDonors() {
    showLoading();

    try {
        let url = API_URL + "?page=" + currentPage + "&pageSize=" + currentPageSize;

        if (currentBloodFilter && currentBloodFilter !== "") {
            url = url + "&bloodType=" + encodeURIComponent(currentBloodFilter);
        }

        if (currentStatusFilter && currentStatusFilter !== "") {
            url = url + "&status=" + encodeURIComponent(currentStatusFilter);
        }

        if (currentSearchTerm && currentSearchTerm !== "") {
            url = url + "&search=" + encodeURIComponent(currentSearchTerm);
        }

        console.log("Fetching:", url);

        const response = await fetch(url, {
            headers: authHeaders()
        });

        if (!response.ok) {
            throw new Error("HTTP error! status: " + response.status);
        }

        const donors = await response.json();

        const totalCountHeader = response.headers.get('X-Total-Count');
        totalCount = totalCountHeader ? parseInt(totalCountHeader) : donors.length;

        renderTable(donors);
        renderPagination();
        loadStats();

        // Update donors badge in sidebar
        const donorsBadge = document.getElementById('donorsBadge');
        if (donorsBadge) {
            donorsBadge.innerText = totalCount;
        }

    } catch (error) {
        console.error("Error:", error);
        const tbody = document.getElementById('donorsTableBody');
        if (tbody) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="7">❌ Failed to load data<\/td><\/tr>';
        }
    }
}

// ========================================
// RENDER TABLE
// ========================================
function renderTable(donors) {
    const tbody = document.getElementById('donorsTableBody');

    if (!donors || donors.length === 0) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="7">📭 No data available<\/td><\/tr>';
        return;
    }

    let html = '';
    for (let i = 0; i < donors.length; i++) {
        const donor = donors[i];
        html = html + `
            <tr>
                <td>
                    <div class="donor-cell">
                        <div class="donor-avatar">${getInitial(donor.name)}<\/div>
                        <div class="donor-info">
                            <div class="donor-name">${escapeHtml(donor.name)}<\/div>
                            <div class="donor-email">${escapeHtml(donor.email || '')}<\/div>
                        <\/div>
                    <\/div>
                <\/td>
                <td><span class="blood-badge blood-${getBloodClass(donor.bloodType)}">${donor.bloodType || '??'}<\/span><\/td>
                <td>${donor.phone || '—'}<\/td>
                <td>${donor.email || '—'}<\/td>
                <td>${donor.donationsCount || 0}<\/td>
                <td><span class="status-badge status-active">Active<\/span><\/td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit" onclick="editDonor(${donor.id})">
                            <i class="fa-regular fa-pen-to-square"><\/i>
                        <\/button>
                        <button class="action-btn delete" onclick="deleteDonor(${donor.id})">
                            <i class="fa-regular fa-trash-can"><\/i>
                        <\/button>
                    <\/div>
                <\/td>
            <\/tr>
        `;
    }
    tbody.innerHTML = html;
}

function renderPagination() {
    const totalPages = Math.ceil(totalCount / currentPageSize);
    const paginationDiv = document.getElementById('pagination');

    if (totalPages <= 1) {
        paginationDiv.innerHTML = '';
        return;
    }

    let html = '';
    for (let i = 1; i <= totalPages; i++) {
        const activeClass = (i === currentPage) ? 'active' : '';
        html = html + `<button class="${activeClass}" onclick="goToPage(${i})">${i}<\/button>`;
    }
    paginationDiv.innerHTML = html;
}

async function loadStats() {
    try {
        const response = await fetch(API_URL + "/stats", {
            headers: authHeaders()
        });

        if (response.ok) {
            const stats = await response.json();
            document.getElementById('totalDonors').innerText = stats.totalDonors || 0;
            document.getElementById('activeDonors').innerText = stats.activeDonors || 0;
            document.getElementById('totalDonations').innerText = stats.totalDonations || 0;
            document.getElementById('monthlyDonations').innerText = stats.monthlyDonations || 0;
        }
    } catch (e) {
        console.log("Stats API not available");
    }
}

function goToPage(page) {
    currentPage = page;
    loadDonors();
}

function filterDonors() {
    currentBloodFilter = document.getElementById('bloodFilter').value;
    currentStatusFilter = document.getElementById('statusFilter').value;
    currentSearchTerm = document.getElementById('searchInput').value;
    currentPage = 1;
    loadDonors();
}

function getInitial(name) {
    if (!name) return '?';
    return name.charAt(0).toUpperCase();
}

function getBloodClass(bloodType) {
    const map = {
        'A+': 'Aplus', 'A-': 'Aminus',
        'B+': 'Bplus', 'B-': 'Bminus',
        'O+': 'Oplus', 'O-': 'Ominus',
        'AB+': 'ABplus', 'AB-': 'ABminus'
    };
    return map[bloodType] || 'Oplus';
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// ADD DONOR
// ========================================
async function addDonor() {
    const donorData = {
        name: document.getElementById("donorName").value,
        email: document.getElementById("donorEmail").value,
        bloodType: document.getElementById("donorBloodType").value,
        phone: document.getElementById("donorPhone").value,
        lastDonationDate: new Date().toISOString()
    };

    if (!donorData.name || !donorData.bloodType) {
        showToast("Please enter name and blood type", "error");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                'Authorization': 'Bearer ' + getToken()
            },
            body: JSON.stringify(donorData)
        });

        if (response.ok) {
            closeModal();
            currentPage = 1;
            loadDonors();
            showToast("✅ Donor added successfully", "success");
        } else {
            showToast("❌ Error saving donor", "error");
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("❌ Connection failed", "error");
    }
}

// ========================================
// DELETE DONOR
// ========================================
async function deleteDonor(id) {
    if (!confirm('⚠️ Are you sure you want to delete this donor?')) return;

    try {
        const response = await fetch(API_URL + "/" + id, {
            method: 'DELETE',
            headers: authHeaders()
        });

        if (response.ok) {
            loadDonors();
            showToast("🗑️ Donor deleted successfully", "success");
        } else {
            showToast("❌ Failed to delete", "error");
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("❌ Connection failed", "error");
    }
}

// ========================================
// EDIT DONOR
// ========================================
function editDonor(id) {
    fetch(API_URL + "/" + id, { headers: authHeaders() })
        .then(function (res) { return res.json(); })
        .then(function (donor) {
            editingId = id;
            document.getElementById("donorName").value = donor.name;
            document.getElementById("donorEmail").value = donor.email || '';
            document.getElementById("donorBloodType").value = donor.bloodType;
            document.getElementById("donorPhone").value = donor.phone || '';
            openModal();

            const saveBtn = document.querySelector('#donorModal .btn-save');
            saveBtn.innerText = 'Update';
            saveBtn.onclick = function () { updateDonor(); };
        })
        .catch(function (error) {
            console.error("Error:", error);
            showToast("Failed to load donor data", "error");
        });
}

async function updateDonor() {
    const donorData = {
        name: document.getElementById("donorName").value,
        email: document.getElementById("donorEmail").value,
        bloodType: document.getElementById("donorBloodType").value,
        phone: document.getElementById("donorPhone").value,
        lastDonationDate: new Date().toISOString()
    };

    try {
        const response = await fetch(API_URL + "/" + editingId, {
            method: 'PUT',
            headers: {
                "Content-Type": "application/json",
                'Authorization': 'Bearer ' + getToken()
            },
            body: JSON.stringify(donorData)
        });

        if (response.ok) {
            closeModal();
            loadDonors();
            showToast("✏️ Donor updated successfully", "success");

            const saveBtn = document.querySelector('#donorModal .btn-save');
            saveBtn.innerText = 'Save';
            saveBtn.onclick = addDonor;
            editingId = null;
        } else {
            showToast("❌ Update failed", "error");
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("❌ Connection failed", "error");
    }
}

// ========================================
// MODAL CONTROLS
// ========================================
function openModal() {
    document.getElementById("donorModal").classList.add("show");
}

function closeModal() {
    document.getElementById("donorModal").classList.remove("show");

    document.getElementById("donorName").value = '';
    document.getElementById("donorEmail").value = '';
    document.getElementById("donorBloodType").value = '';
    document.getElementById("donorPhone").value = '';

    const saveBtn = document.querySelector('#donorModal .btn-save');
    saveBtn.innerText = 'Save';
    saveBtn.onclick = addDonor;
    editingId = null;
}

// ========================================
// LOGOUT
// ========================================
function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "index.html";
}

// ========================================
// INITIALIZE
// ========================================
document.addEventListener('DOMContentLoaded', function () {
    if (!getToken()) {
        window.location.href = "index.html";
        return;
    }

    // Load user data first
    loadUserData();

    // Start notification badge refresh
    startBadgeRefresh();

    loadDonors();
});