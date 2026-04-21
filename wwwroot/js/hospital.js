// ========================================
// HOSPITAL PAGE SCRIPT
// ========================================

const HOSPITAL_API = "/api/Hospital/stats";
const DONOR_API = "/api/Donor";
const REQUEST_API = "/api/Request";
const NOTIFICATION_API = "/api/Notification";

let hospitalStats = null;
let currentEditType = null;
let hospitalChart = null;

// ========================================
// HELPER FUNCTIONS
// ========================================

function getToken() {
    return localStorage.getItem('token');
}

function authHeaders() {
    const token = getToken();
    return {
        'Authorization': token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json'
    };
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

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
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
// LOAD HOSPITAL STATS
// ========================================

async function loadHospitalStats() {
    try {
        console.log("Loading hospital stats...");

        const response = await fetch(HOSPITAL_API, {
            method: 'GET',
            headers: authHeaders()
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        hospitalStats = await response.json();
        console.log("Hospital stats loaded:", hospitalStats);

        updateUI();

    } catch (error) {
        console.error("Error loading hospital stats:", error);
        showToast("Failed to load hospital data", true);
        // Use fallback data
        hospitalStats = {
            totalBeds: 500,
            availableBeds: 127,
            occupancyRate: 74.6,
            admittedToday: 248,
            dischargedToday: 139,
            lastUpdated: new Date().toISOString()
        };
        updateUI();
    }
}

function updateUI() {
    // Update stats cards
    document.getElementById('totalBeds').innerText = hospitalStats.totalBeds || 0;
    document.getElementById('availableBeds').innerText = hospitalStats.availableBeds || 0;
    document.getElementById('occupancyRate').innerText = (hospitalStats.occupancyRate || 0).toFixed(1) + '%';
    document.getElementById('lastUpdated').innerText = formatDate(hospitalStats.lastUpdated);

    // Update capacity display
    document.getElementById('displayTotalBeds').innerText = hospitalStats.totalBeds || 0;
    document.getElementById('displayAvailableBeds').innerText = hospitalStats.availableBeds || 0;
    const occupied = (hospitalStats.totalBeds || 0) - (hospitalStats.availableBeds || 0);
    document.getElementById('occupiedBeds').innerText = occupied;

    // Update occupancy progress
    const occupancyPercent = hospitalStats.occupancyRate || 0;
    document.getElementById('occupancyPercent').innerText = occupancyPercent.toFixed(1) + '%';
    document.getElementById('occupancyFill').style.width = occupancyPercent + '%';

    // Update admissions and discharges
    document.getElementById('admittedToday').innerText = hospitalStats.admittedToday || 0;
    document.getElementById('dischargedToday').innerText = hospitalStats.dischargedToday || 0;

    // Generate weekly stats (mock data for now)
    generateWeeklyStats();
}

function generateWeeklyStats() {
    // This would come from API in real scenario
    const weeklyAdmissions = [45, 52, 48, 61, 55, 49, 53];
    const weeklyDischarges = [42, 48, 45, 58, 52, 46, 50];

    const totalAdmittedWeek = weeklyAdmissions.reduce((a, b) => a + b, 0);
    const totalDischargedWeek = weeklyDischarges.reduce((a, b) => a + b, 0);
    const totalAdmittedMonth = totalAdmittedWeek * 4;
    const totalDischargedMonth = totalDischargedWeek * 4;

    document.getElementById('admittedWeek').innerText = totalAdmittedWeek;
    document.getElementById('admittedMonth').innerText = totalAdmittedMonth;
    document.getElementById('dischargedWeek').innerText = totalDischargedWeek;
    document.getElementById('dischargedMonth').innerText = totalDischargedMonth;

    initHospitalChart(weeklyAdmissions, weeklyDischarges);
}

// ========================================
// CHART
// ========================================

function initHospitalChart(admissions, discharges) {
    const ctx = document.getElementById('hospitalChart');
    if (!ctx) return;

    if (hospitalChart) hospitalChart.destroy();

    const chartType = document.getElementById('chartType')?.value || 'both';
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    let datasets = [];

    if (chartType === 'both' || chartType === 'admissions') {
        datasets.push({
            label: 'Admissions',
            data: admissions,
            borderColor: '#22c55e',
            backgroundColor: 'rgba(34, 197, 94, 0.1)',
            borderWidth: 2,
            fill: true,
            tension: 0.4
        });
    }

    if (chartType === 'both' || chartType === 'discharges') {
        datasets.push({
            label: 'Discharges',
            data: discharges,
            borderColor: '#a855f7',
            backgroundColor: 'rgba(168, 85, 247, 0.1)',
            borderWidth: 2,
            fill: true,
            tension: 0.4
        });
    }

    hospitalChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: days,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#a0a0c0' }
                },
                tooltip: {
                    backgroundColor: '#1a0a40',
                    titleColor: '#a855f7',
                    bodyColor: '#fff'
                }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(168, 85, 247, 0.1)' },
                    ticks: { color: '#a0a0c0', stepSize: 20 }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#a0a0c0' }
                }
            }
        }
    });
}

// ========================================
// EDIT FUNCTIONS
// ========================================

function openEditModal(type) {
    currentEditType = type;
    const modal = document.getElementById('editModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalLabel = document.getElementById('modalLabel');
    const editValue = document.getElementById('editValue');

    let currentValue = 0;
    let title = '';
    let label = '';

    switch (type) {
        case 'beds':
            title = 'Edit Bed Capacity';
            label = 'Total Beds';
            currentValue = hospitalStats.totalBeds;
            break;
        case 'admitted':
            title = 'Edit Admissions';
            label = 'Admitted Today';
            currentValue = hospitalStats.admittedToday;
            break;
        case 'discharged':
            title = 'Edit Discharges';
            label = 'Discharged Today';
            currentValue = hospitalStats.dischargedToday;
            break;
    }

    modalTitle.innerHTML = `<i class="fa-solid fa-pen"></i> ${title}`;
    modalLabel.innerText = label;
    editValue.value = currentValue;
    modal.classList.add('show');
}

function closeModal() {
    document.getElementById('editModal').classList.remove('show');
    currentEditType = null;
}

async function saveEdit() {
    const newValue = parseInt(document.getElementById('editValue').value);

    if (isNaN(newValue) || newValue < 0) {
        showToast("Please enter a valid number", true);
        return;
    }

    try {
        let url = '';
        let body = {};

        switch (currentEditType) {
            case 'beds':
                url = HOSPITAL_API.replace('/stats', '/beds/') + newValue;
                break;
            case 'admitted':
                url = HOSPITAL_API.replace('/stats', '/admitted/') + newValue;
                break;
            case 'discharged':
                url = HOSPITAL_API.replace('/stats', '/discharged/') + newValue;
                break;
        }

        const response = await fetch(url, {
            method: 'PUT',
            headers: authHeaders()
        });

        if (response.ok) {
            closeModal();
            loadHospitalStats();
            showToast("Updated successfully", false);
        } else {
            // Fallback: update locally
            if (currentEditType === 'beds') hospitalStats.totalBeds = newValue;
            if (currentEditType === 'admitted') hospitalStats.admittedToday = newValue;
            if (currentEditType === 'discharged') hospitalStats.dischargedToday = newValue;
            hospitalStats.occupancyRate = ((hospitalStats.totalBeds - hospitalStats.availableBeds) / hospitalStats.totalBeds) * 100;
            updateUI();
            closeModal();
            showToast("Updated locally", false);
        }
    } catch (error) {
        // Fallback: update locally
        if (currentEditType === 'beds') hospitalStats.totalBeds = newValue;
        if (currentEditType === 'admitted') hospitalStats.admittedToday = newValue;
        if (currentEditType === 'discharged') hospitalStats.dischargedToday = newValue;
        hospitalStats.occupancyRate = ((hospitalStats.totalBeds - hospitalStats.availableBeds) / hospitalStats.totalBeds) * 100;
        updateUI();
        closeModal();
        showToast("Updated locally", false);
    }
}

function refreshStats() {
    loadHospitalStats();
    showToast("Data refreshed", false);
}

// ========================================
// CHART TYPE CHANGE
// ========================================

function initChartTypeSelector() {
    const chartType = document.getElementById('chartType');
    if (chartType) {
        chartType.addEventListener('change', () => {
            generateWeeklyStats();
        });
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
            document.getElementById('userName').innerText = user.name || 'Admin';
            document.getElementById('userEmail').innerText = user.email || 'admin@bbms.com';
            document.getElementById('userAvatar').innerText = (user.name || 'A').charAt(0).toUpperCase();
        } catch (e) { }
    }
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
    console.log("Hospital page loaded");
    loadUserData();
    updateSidebarBadges();
    loadHospitalStats();
    initChartTypeSelector();
});