// ========================================
// API CONFIGURATION
// ========================================
const API_URL = "/api/Request";
const NOTIFICATION_API = "/api/Notification";
const DONOR_API = "/api/Donor";

// ========================================
// GLOBAL VARIABLES
// ========================================
let allRequests = [];
let currentFilter = "all";
let currentSearch = "";
let currentBloodFilter = "";
let currentPage = 1;
const itemsPerPage = 10;
let currentProcessId = null;
let badgeInterval = null;

// ========================================
// USER DATA FUNCTIONS
// ========================================

function loadUserData() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const userData = JSON.parse(savedUser);

            const userNameSpan = document.getElementById('userName');
            if (userNameSpan) {
                userNameSpan.innerText = userData.name || userData.fullName || "Admin";
            }

            const userEmailSpan = document.getElementById('userEmail');
            if (userEmailSpan && userData.email) {
                userEmailSpan.innerText = userData.email;
            }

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
// SIDEBAR BADGES (Donors, Requests, Notifications)
// ========================================

async function updateDonorsBadge() {
    try {
        const response = await fetch(DONOR_API, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (response.ok) {
            const donors = await response.json();
            const donorsCount = donors.length;
            const donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) {
                donorsBadge.innerText = donorsCount;
                console.log(`✅ Donors badge updated: ${donorsCount}`);
            }
        }
    } catch (error) {
        console.error("Error fetching donors count:", error);
    }
}

async function updateNotificationBadge() {
    try {
        const response = await fetch(NOTIFICATION_API + '/unread', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (response.ok) {
            const unreadNotifications = await response.json();
            const unreadCount = unreadNotifications.length;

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

            console.log(`🔔 Unread notifications: ${unreadCount}`);
        }
    } catch (error) {
        console.error('Error fetching notification badge:', error);
    }
}

async function updateAllBadges() {
    await updateDonorsBadge();
    await updateNotificationBadge();
}

function startBadgeRefresh() {
    if (badgeInterval) clearInterval(badgeInterval);
    updateAllBadges();
    badgeInterval = setInterval(updateAllBadges, 10000);
}

// ========================================
// HELPER FUNCTIONS
// ========================================
function getToken() {
    return localStorage.getItem("token");
}

function authHeaders() {
    return {
        'Authorization': getToken() ? `Bearer ${getToken()}` : '',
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
    `;
    toast.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function showLoading() {
    const tbody = document.getElementById('requestsTableBody');
    if (tbody) {
        tbody.innerHTML = '<tr class="loading-row"><td colspan="8"><i class="fa-solid fa-spinner fa-spin"></i> Loading...<\/td><\/tr>';
    }
}

function formatDate(dateString) {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US');
}

function getStatusBadge(status) {
    const classes = {
        'Pending': 'status-pending',
        'Approved': 'status-approved',
        'Rejected': 'status-rejected'
    };
    const texts = {
        'Pending': 'Pending',
        'Approved': 'Approved',
        'Rejected': 'Rejected'
    };
    return `<span class="status-badge ${classes[status] || 'status-pending'}">${texts[status] || status}<\/span>`;
}

function escapeHtml(text) {
    if (!text || text === '—') return text;
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// LOAD REQUESTS
// ========================================
async function loadRequests() {
    showLoading();
    try {
        const response = await fetch(API_URL, { headers: authHeaders() });
        if (!response.ok) throw new Error('Failed to load');

        allRequests = await response.json();
        console.log("Loaded requests:", allRequests);

        updateStats();
        renderTable();
    } catch (error) {
        console.error("Error loading requests:", error);
        const tbody = document.getElementById('requestsTableBody');
        if (tbody) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="8">❌ Failed to load data<\/td><\/tr>';
        }
        showToast('Failed to load data', 'error');
    }
}

function updateStats() {
    const total = allRequests.length;
    const pending = allRequests.filter(r => r.status === "Pending" || r.Status === "Pending").length;
    const approved = allRequests.filter(r => r.status === "Approved" || r.Status === "Approved").length;
    const rejected = allRequests.filter(r => r.status === "Rejected" || r.Status === "Rejected").length;

    document.getElementById('totalRequests').innerText = total;
    document.getElementById('pendingRequests').innerText = pending;
    document.getElementById('approvedRequests').innerText = approved;
    document.getElementById('rejectedRequests').innerText = rejected;
    document.getElementById('requestsBadge').innerText = pending;
}

function getFilteredRequests() {
    return allRequests.filter(r => {
        const status = r.status || r.Status;
        const bloodType = r.bloodType || r.BloodType;
        const patientName = r.patientName || r.PatientName || '';
        const hospitalName = r.hospitalName || r.HospitalName || '';

        if (currentFilter !== "all" && status !== currentFilter) return false;
        if (currentBloodFilter && bloodType !== currentBloodFilter) return false;
        if (currentSearch) {
            const search = currentSearch.toLowerCase();
            const idMatch = r.id.toString().includes(search);
            const patientMatch = patientName.toLowerCase().includes(search);
            const hospitalMatch = hospitalName.toLowerCase().includes(search);
            if (!idMatch && !patientMatch && !hospitalMatch) return false;
        }
        return true;
    });
}

function renderTable() {
    const filtered = getFilteredRequests();
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const pageData = filtered.slice(start, start + itemsPerPage);

    const tbody = document.getElementById('requestsTableBody');
    if (pageData.length === 0) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="8">📭 No requests found<\/td><\/tr>';
        document.getElementById('pagination').innerHTML = '';
        return;
    }

    let html = '';
    for (let i = 0; i < pageData.length; i++) {
        const r = pageData[i];

        const id = r.id;
        const patientName = r.patientName || r.PatientName || '—';
        const bloodType = r.bloodType || r.BloodType || '??';
        const quantity = r.quantity || r.Quantity || 0;
        const hospitalName = r.hospitalName || r.HospitalName || '—';
        const requestDate = r.requestDate || r.RequestDate;
        const status = r.status || r.Status || 'Pending';

        html += `
            <tr>
                <td><strong>#${id}<\/strong><\/td>
                <td>${escapeHtml(patientName)}<\/td>
                <td><span class="blood-badge">${escapeHtml(bloodType)}<\/span><\/td>
                <td>${quantity}<\/td>
                <td>${escapeHtml(hospitalName)}<\/td>
                <td>${formatDate(requestDate)}<\/td>
                <td>${getStatusBadge(status)}<\/td>
                <td>
                    <div class="action-buttons">
                        ${status === "Pending" ?
                `<button class="action-btn process" onclick="openProcessModal(${id})"><i class="fa-solid fa-gear"></i><\/button>` : ''}
                    <\/div>
                <\/td>
            <\/tr>
        `;
    }
    tbody.innerHTML = html;

    let pagHtml = '';
    for (let i = 1; i <= totalPages; i++) {
        pagHtml += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}<\/button>`;
    }
    document.getElementById('pagination').innerHTML = pagHtml;
}

function goToPage(page) {
    currentPage = page;
    renderTable();
}

function filterRequests() {
    currentSearch = document.getElementById('searchInput').value;
    currentBloodFilter = document.getElementById('bloodTypeFilter').value;
    currentPage = 1;
    renderTable();
}

// ========================================
// CREATE REQUEST
// ========================================
async function createRequest() {
    const requestData = {
        patientName: document.getElementById('patientName').value,
        bloodType: document.getElementById('requestBloodType').value,
        quantity: parseInt(document.getElementById('quantity').value) || 1,
        hospital: document.getElementById('hospital').value,
        notes: document.getElementById('notes').value
    };

    console.log("📤 Sending request:", requestData);

    if (!requestData.patientName || !requestData.bloodType || !requestData.hospital) {
        showToast('Please enter patient name, blood type, and hospital', 'error');
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(requestData)
        });

        const responseData = await response.json();
        console.log("📥 Response:", responseData);

        if (response.ok) {
            closeRequestModal();
            loadRequests();
            updateAllBadges();
            showToast('Request submitted successfully', 'success');
        } else {
            showToast('Failed to submit request', 'error');
        }
    } catch (error) {
        console.error('❌ Error:', error);
        showToast('Connection error', 'error');
    }
}

// ========================================
// PROCESS REQUEST
// ========================================
function openProcessModal(id) {
    currentProcessId = id;
    console.log("Opening process modal for request ID:", id);
    document.getElementById('processModal').classList.add('show');
}

function closeProcessModal() {
    document.getElementById('processModal').classList.remove('show');
    currentProcessId = null;
}

async function processRequest() {
    if (!currentProcessId) {
        console.log("No process ID");
        return;
    }

    console.log("⚙️ Processing request ID:", currentProcessId);

    try {
        const response = await fetch(`${API_URL}/${currentProcessId}/process`, {
            method: 'PUT',
            headers: authHeaders()
        });

        console.log("📥 Process response status:", response.status);

        if (response.ok) {
            const result = await response.json();
            console.log("✅ Process result:", result);
            closeProcessModal();
            loadRequests();
            updateAllBadges();
            showToast('Request processed successfully', 'success');
        } else {
            const errorText = await response.text();
            console.error("❌ Process failed:", errorText);
            showToast('Failed to process request', 'error');
        }
    } catch (error) {
        console.error('❌ Error processing request:', error);
        showToast('Connection error', 'error');
    }
}

// ========================================
// MODAL CONTROLS
// ========================================
function openRequestModal() {
    document.getElementById('requestModal').classList.add('show');
}

function closeRequestModal() {
    document.getElementById('requestModal').classList.remove('show');
    document.getElementById('patientName').value = '';
    document.getElementById('requestBloodType').value = '';
    document.getElementById('quantity').value = '';
    document.getElementById('hospital').value = '';
    document.getElementById('notes').value = '';
}

// ========================================
// LOGOUT
// ========================================
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// ========================================
// INITIALIZE
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 Requests page loaded");

    // Load user data first
    loadUserData();

    // Start badge refresh (updates donors, requests, notifications)
    startBadgeRefresh();

    loadRequests();

    // Filter tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.status;
            currentPage = 1;
            renderTable();
        });
    });

    const confirmBtn = document.getElementById('confirmProcessBtn');
    if (confirmBtn) {
        confirmBtn.onclick = processRequest;
    }
});