// ========================================
// API CONFIGURATION
// ========================================
const DONOR_API = "/api/Donor";
const REQUEST_API = "/api/Request";
const INVENTORY_API = "/api/BloodUnit";
const USER_API = "/api/Auth/current";
const NOTIFICATION_API_URL = "/api/Notification";
const HOSPITAL_API = "/api/Hospital/stats";

// ========================================
// DASHBOARD MAIN SCRIPT
// ========================================

// ========================================
// 1. UPDATE DATE
// ========================================
function updateDate() {
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        const now = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.innerText = now.toLocaleDateString('en-US', options);
    }
}

// ========================================
// 2. SHOW TOAST NOTIFICATION
// ========================================
function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 30px;
        left: 30px;
        background: ${isError ? '#ff2d6f' : '#1e1a3a'};
        backdrop-filter: blur(12px);
        padding: 12px 24px;
        border-radius: 50px;
        color: white;
        font-size: 14px;
        z-index: 9999;
        border: 1px solid rgba(168, 85, 247, 0.4);
        font-family: 'Inter', sans-serif;
    `;
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ========================================
// 3. ANIMATE NUMBER COUNT
// ========================================
function animateNumber(elementId, targetValue) {
    const element = document.getElementById(elementId);
    if (!element) return;

    let start = 0;
    let duration = 800;
    let stepTime = 20;
    let steps = duration / stepTime;
    let increment = targetValue / steps;
    let current = 0;

    const interval = setInterval(() => {
        current += increment;
        if (current >= targetValue) {
            element.innerText = targetValue.toLocaleString();
            clearInterval(interval);
        } else {
            element.innerText = Math.floor(current).toLocaleString();
        }
    }, stepTime);
}

// ========================================
// 4. FETCH DONORS FROM API
// ========================================
async function loadDonors() {
    try {
        console.log("🔄 [1/5] Loading donors data...");

        const response = await fetch(DONOR_API, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const donors = await response.json();
        const totalDonors = donors.length;
        const activeDonors = donors.filter(d => d.status === true || d.status === "active").length;

        animateNumber('donors', totalDonors);

        const activeElement = document.getElementById('activeDonors');
        if (activeElement) activeElement.innerText = activeDonors;

        const donorsBadge = document.getElementById('donorsBadge');
        if (donorsBadge) donorsBadge.innerText = totalDonors;

        const footerDonorsCount = document.getElementById('footerDonorsCount');
        if (footerDonorsCount) footerDonorsCount.innerText = totalDonors;

        const donorsChange = document.getElementById('donorsChange');
        if (donorsChange) {
            donorsChange.innerHTML = '<i class="fa-solid fa-arrow-up"></i> 12.5%';
            donorsChange.className = 'stat-change positive';
        }

        console.log(`✅ Loaded ${totalDonors} donors (${activeDonors} active)`);
        return totalDonors;

    } catch (error) {
        console.error("❌ Error loading donors:", error);
        const donorsEl = document.getElementById('donors');
        if (donorsEl) donorsEl.innerText = '0';
        showToast("Failed to load donors data", true);
        return 0;
    }
}

// ========================================
// 5. FETCH REQUESTS FROM API
// ========================================
async function loadRequests() {
    try {
        console.log("🔄 [2/5] Loading requests data...");

        const response = await fetch(REQUEST_API, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const requests = await response.json();

        const pending = requests.filter(r => r.status === "Pending" || r.status === "pending").length;
        const approved = requests.filter(r => r.status === "Approved" || r.status === "approved").length;
        const rejected = requests.filter(r => r.status === "Rejected" || r.status === "rejected").length;
        const total = requests.length;

        animateNumber('pending', pending);
        animateNumber('approved', approved);

        const requestsBadge = document.getElementById('requestsBadge');
        if (requestsBadge) requestsBadge.innerText = pending;

        const footerPendingCount = document.getElementById('footerPendingCount');
        if (footerPendingCount) footerPendingCount.innerText = pending;

        if (total > 0) {
            const pendingPercent = ((pending / total) * 100).toFixed(1);
            const approvedPercent = ((approved / total) * 100).toFixed(1);

            const pendingChange = document.getElementById('pendingChange');
            const approvedChange = document.getElementById('approvedChange');

            if (pendingChange) {
                pendingChange.innerHTML = `<i class="fa-solid fa-arrow-down"></i> ${pendingPercent}%`;
                pendingChange.className = 'stat-change negative';
            }
            if (approvedChange) {
                approvedChange.innerHTML = `<i class="fa-solid fa-arrow-up"></i> ${approvedPercent}%`;
                approvedChange.className = 'stat-change positive';
            }
        }

        console.log(`✅ Loaded ${total} requests (Pending: ${pending}, Approved: ${approved}, Rejected: ${rejected})`);
        return { pending, approved, rejected };

    } catch (error) {
        console.error("❌ Error loading requests:", error);
        const pendingEl = document.getElementById('pending');
        const approvedEl = document.getElementById('approved');
        if (pendingEl) pendingEl.innerText = '0';
        if (approvedEl) approvedEl.innerText = '0';
        showToast("Failed to load requests data", true);
        return { pending: 0, approved: 0, rejected: 0 };
    }
}

// ========================================
// 6. FETCH BLOOD UNITS FROM API
// ========================================
async function loadBloodUnits() {
    try {
        console.log("🔄 [3/5] Loading blood units data...");

        const response = await fetch(INVENTORY_API, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const units = await response.json();

        let totalUnits = 0;
        if (units && units.length > 0) {
            totalUnits = units.reduce((sum, u) => sum + (u.quantity || u.Quantity || 0), 0);
        } else {
            console.log("No blood units found in database");
            const bloodEl = document.getElementById('blood');
            if (bloodEl) bloodEl.innerText = '0';
        }

        animateNumber('blood', totalUnits);

        const bloodChange = document.getElementById('bloodChange');
        if (bloodChange) {
            bloodChange.innerHTML = '<i class="fa-solid fa-arrow-up"></i> 8.3%';
            bloodChange.className = 'stat-change positive';
        }

        console.log(`✅ Loaded ${totalUnits} blood units`);
        return totalUnits;

    } catch (error) {
        console.error("❌ Error loading blood units:", error);
        const bloodEl = document.getElementById('blood');
        if (bloodEl) bloodEl.innerText = '0';
        return 0;
    }
}

// ========================================
// 7. FETCH HOSPITAL STATS FROM API (DYNAMIC)
// ========================================
// ========================================
// 7. FETCH HOSPITAL STATS FROM API (DYNAMIC)
// ========================================
async function loadHospitalStats() {
    try {
        console.log("🔄 [4/5] Loading hospital stats...");

        const token = localStorage.getItem('token');
        if (!token) {
            console.log("No token found, using fallback hospital data");
            useFallbackHospitalData();
            return;
        }

        const response = await fetch(HOSPITAL_API, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                console.log("Unauthorized, using fallback hospital data");
                useFallbackHospitalData();
                return;
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const stats = await response.json();
        console.log("✅ Hospital stats loaded:", stats);

        // Update Hospital Capacity
        const hospitalCapacity = document.getElementById('hospitalCapacity');
        if (hospitalCapacity) {
            hospitalCapacity.innerHTML = `${stats.totalBeds || 500} <span class="small-text">Beds</span>`;
        }

        // Update Available Beds
        const availableBeds = document.getElementById('availableBeds');
        if (availableBeds) availableBeds.innerText = stats.availableBeds || 127;

        // Update Occupancy Rate
        const occupancyRate = document.getElementById('occupancyRate');
        if (occupancyRate) {
            occupancyRate.innerText = `${(stats.occupancyRate || 74.6).toFixed(1)}%`;
        }

        // Update Occupancy Bar
        const occupancyBar = document.getElementById('occupancyBar');
        if (occupancyBar) {
            occupancyBar.style.width = `${stats.occupancyRate || 74.6}%`;
        }

        // Update Admitted Today
        const inToday = document.getElementById('inToday');
        if (inToday) inToday.innerText = stats.admittedToday || 248;

        // Update Discharged Today
        const outToday = document.getElementById('outToday');
        if (outToday) outToday.innerText = stats.dischargedToday || 139;

        // Update change percentages
        const occupancyChange = document.getElementById('occupancyChange');
        if (occupancyChange) {
            occupancyChange.innerHTML = '<i class="fa-solid fa-arrow-up"></i> 2.3%';
            occupancyChange.className = 'stat-change positive';
        }

        const inTodayChange = document.getElementById('inTodayChange');
        if (inTodayChange) {
            inTodayChange.innerHTML = '<i class="fa-solid fa-arrow-up"></i> 3.14%';
            inTodayChange.className = 'stat-change positive';
        }

        const outTodayChange = document.getElementById('outTodayChange');
        if (outTodayChange) {
            outTodayChange.innerHTML = '<i class="fa-solid fa-arrow-up"></i> 4.1%';
            outTodayChange.className = 'stat-change positive';
        }

        return stats;

    } catch (error) {
        console.error("❌ Error loading hospital stats:", error);
        useFallbackHospitalData();
        return null;
    }
}
function useFallbackHospitalData() {
    const hospitalCapacity = document.getElementById('hospitalCapacity');
    if (hospitalCapacity) hospitalCapacity.innerHTML = '500 <span class="small-text">Beds</span>';

    const availableBeds = document.getElementById('availableBeds');
    if (availableBeds) availableBeds.innerText = '127';

    const occupancyRate = document.getElementById('occupancyRate');
    if (occupancyRate) occupancyRate.innerText = '74.6%';

    const occupancyBar = document.getElementById('occupancyBar');
    if (occupancyBar) occupancyBar.style.width = '74.6%';

    const inToday = document.getElementById('inToday');
    if (inToday) inToday.innerText = '248';

    const outToday = document.getElementById('outToday');
    if (outToday) outToday.innerText = '139';

    console.log("Using fallback hospital data");
}

// ========================================
// 8. INITIALIZE REVENUE CHART
// ========================================
let revenueChart = null;

const revenueData = {
    '2023': [450000, 480000, 520000, 550000, 580000, 610000, 640000, 670000, 700000, 730000, 760000, 800000],
    '2024': [614000, 580000, 620000, 650000, 680000, 720000, 750000, 780000, 810000, 840000, 870000, 900000],
    '2025': [700000, 720000, 750000, 780000, 810000, 850000, 880000, 920000, 950000, 980000, 1020000, 1050000]
};

function initRevenueChart(year = '2024') {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;

    if (revenueChart) revenueChart.destroy();

    const data = revenueData[year];
    const total = data.reduce((a, b) => a + b, 0);
    const avg = total / 12;
    const highest = Math.max(...data);
    const firstMonth = data[0];
    const lastMonth = data[11];
    const growth = ((lastMonth - firstMonth) / firstMonth * 100).toFixed(1);

    const totalRevenueEl = document.getElementById('totalRevenue');
    const avgRevenueEl = document.getElementById('avgRevenue');
    const highestRevenueEl = document.getElementById('highestRevenue');
    const growthElement = document.getElementById('growthRevenue');

    if (totalRevenueEl) totalRevenueEl.innerText = '$' + total.toLocaleString();
    if (avgRevenueEl) avgRevenueEl.innerText = '$' + Math.floor(avg).toLocaleString();
    if (highestRevenueEl) highestRevenueEl.innerText = '$' + highest.toLocaleString();

    if (growthElement) {
        growthElement.innerHTML = (growth >= 0 ? '+' : '') + growth + '%';
        growthElement.className = growth >= 0 ? 'positive' : 'negative';
    }

    revenueChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            datasets: [{
                label: 'Revenue',
                data: data,
                borderColor: '#a855f7',
                backgroundColor: 'rgba(168, 85, 247, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#fff',
                pointRadius: 5,
                pointHoverRadius: 8,
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#1a0a40',
                    titleColor: '#a855f7',
                    bodyColor: '#fff',
                    callbacks: {
                        label: (context) => `$${context.raw.toLocaleString()}`
                    }
                }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(168, 85, 247, 0.1)' },
                    ticks: {
                        color: '#a0a0c0',
                        callback: (value) => `$${value.toLocaleString()}`
                    }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#a0a0c0' }
                }
            }
        }
    });

    console.log(`✅ Revenue chart initialized for ${year}`);
}

// ========================================
// 9. THEME TOGGLE (Dark/Light Mode)
// ========================================
function initThemeToggle() {
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
        toggle.addEventListener('click', () => {
            document.body.classList.toggle('light-theme');
            const icon = toggle.querySelector('i');
            if (document.body.classList.contains('light-theme')) {
                icon.className = 'fa-solid fa-sun';
            } else {
                icon.className = 'fa-solid fa-moon';
            }
        });
    }
}

// ========================================
// 10. NOTIFICATIONS PANEL
// ========================================
function initNotifications() {
    const bell = document.getElementById('notificationBell');
    const panel = document.getElementById('notificationsPanel');
    const closeBtn = document.getElementById('closeNotifications');

    if (bell) {
        bell.addEventListener('click', () => {
            if (panel) panel.classList.toggle('open');
        });
    }

    if (closeBtn && panel) {
        closeBtn.addEventListener('click', () => {
            panel.classList.remove('open');
        });
    }
}

// ========================================
// 11. FETCH USER DATA FROM API (WITH FALLBACK)
// ========================================
async function loadUserData() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.log("No token found, using localStorage fallback");
            loadUserFromLocalStorage();
            return;
        }

        const response = await fetch(USER_API, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const userData = await response.json();
            updateUserUI(userData);
            localStorage.setItem('user', JSON.stringify(userData));
            console.log(`✅ User data loaded from API:`, userData);
        } else {
            console.log("API failed, using localStorage fallback");
            loadUserFromLocalStorage();
        }
    } catch (error) {
        console.error("Error loading user data:", error);
        loadUserFromLocalStorage();
    }
}

function loadUserFromLocalStorage() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const userData = JSON.parse(savedUser);
            updateUserUI(userData);
            console.log(`✅ User loaded from localStorage: ${userData.name}`);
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
    console.log("✅ Using default user UI");
}

function updateUserUI(userData) {
    const userNameSpan = document.getElementById('userName');
    if (userNameSpan) {
        userNameSpan.innerText = userData.name || userData.fullName || userData.userName || "Admin";
        console.log(`✅ User name updated: ${userNameSpan.innerText}`);
    }

    const userEmailSpan = document.getElementById('userEmail');
    if (userEmailSpan) {
        userEmailSpan.innerText = userData.email || "admin@bbms.com";
        console.log(`✅ User email updated: ${userEmailSpan.innerText}`);
    }

    const avatar = document.querySelector('.avatar');
    if (avatar) {
        const name = userData.name || userData.fullName || userData.userName || "A";
        avatar.innerText = name.charAt(0).toUpperCase();
        console.log(`✅ Avatar updated: ${avatar.innerText}`);
    }
}

// ========================================
// 12. NOTIFICATION BADGE SYSTEM
// ========================================
async function updateNotificationBadge() {
    try {
        const response = await fetch(NOTIFICATION_API_URL + '/unread', {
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

            const bellDot = document.getElementById('bellDot');
            if (bellDot) {
                if (unreadCount > 0) {
                    bellDot.innerText = unreadCount;
                    bellDot.style.display = 'flex';
                } else {
                    bellDot.innerText = '0';
                    bellDot.style.display = 'none';
                }
            }

            localStorage.setItem('unreadNotificationsCount', unreadCount);
            console.log(`🔔 Unread notifications: ${unreadCount}`);
        }
    } catch (error) {
        console.error('Error fetching notification badge:', error);
    }
}

let badgeRefreshInterval = null;

function startBadgeAutoRefresh() {
    if (badgeRefreshInterval) clearInterval(badgeRefreshInterval);
    updateNotificationBadge();
    badgeRefreshInterval = setInterval(function () {
        updateNotificationBadge();
    }, 10000);
}

// ========================================
// 13. YEAR SELECTOR FOR CHART
// ========================================
function initYearSelector() {
    const yearSelect = document.getElementById('yearSelect');
    if (yearSelect) {
        yearSelect.addEventListener('change', (e) => {
            initRevenueChart(e.target.value);
        });
    }
}

// ========================================
// 14. LOAD RECENT ACTIVITIES
// ========================================
function loadRecentActivities() {
    const container = document.getElementById('recentActivities');
    if (!container) return;

    try {
        const saved = localStorage.getItem('bbms_activities');
        let activities = [];

        if (saved) {
            activities = JSON.parse(saved);
        } else {
            // Generate sample activities
            const user = JSON.parse(localStorage.getItem('user') || '{"name":"Admin"}');
            activities = [
                { id: 1, userName: user.name, action: "LOGIN", details: "User logged in", timestamp: new Date().toISOString() },
                { id: 2, userName: user.name, action: "PAGE_VIEW", details: "Viewed Dashboard", timestamp: new Date(Date.now() - 3600000).toISOString() },
                { id: 3, userName: user.name, action: "CREATE", itemType: "Donor", details: "Added new donor", timestamp: new Date(Date.now() - 7200000).toISOString() }
            ];
            localStorage.setItem('bbms_activities', JSON.stringify(activities));
        }

        const recent = activities.slice(0, 5);

        if (recent.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fa-regular fa-clock"></i><p>No recent activities</p></div>';
            return;
        }

        let html = '';
        for (let i = 0; i < recent.length; i++) {
            const a = recent[i];
            let iconClass = 'PAGE_VIEW';
            let icon = 'fa-eye';

            if (a.action === 'CREATE') { iconClass = 'CREATE'; icon = 'fa-plus-circle'; }
            else if (a.action === 'UPDATE') { iconClass = 'UPDATE'; icon = 'fa-pen'; }
            else if (a.action === 'DELETE') { iconClass = 'DELETE'; icon = 'fa-trash-alt'; }
            else if (a.action === 'LOGIN') { iconClass = 'LOGIN'; icon = 'fa-sign-in-alt'; }
            else if (a.action === 'LOGOUT') { iconClass = 'LOGOUT'; icon = 'fa-sign-out-alt'; }

            html += `
                <div class="activity-timeline-item">
                    <div class="activity-timeline-icon ${iconClass}">
                        <i class="fa-solid ${icon}"></i>
                    </div>
                    <div class="activity-timeline-content">
                        <div class="activity-timeline-title">
                            <span class="activity-timeline-user">${escapeHtml(a.userName)}</span>
                            ${a.action} ${a.itemType ? a.itemType : ''}
                        </div>
                        <div class="activity-timeline-time">
                            <i class="fa-regular fa-clock"></i> ${formatTimeAgo(a.timestamp)}
                        </div>
                    </div>
                </div>
            `;
        }
        container.innerHTML = html;

    } catch (error) {
        console.error("Error loading activities:", error);
        container.innerHTML = '<div class="empty-state"><p>Unable to load activities</p></div>';
    }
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
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// 15. LOGOUT
// ========================================
function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "index.html";
}

// ========================================
// 16. LOAD DASHBOARD (MAIN FUNCTION)
// ========================================
async function loadDashboard() {
    console.log("========================================");
    console.log("🚀 Loading Dashboard...");
    console.log("========================================");

    updateDate();
    initThemeToggle();
    initNotifications();
    initYearSelector();

    await loadUserData();
    await loadDonors();
    await loadRequests();
    await loadBloodUnits();
    await loadHospitalStats();  // Dynamic hospital data

    initRevenueChart();
    loadRecentActivities();

    startBadgeAutoRefresh();

    console.log("========================================");
    console.log("✅ Dashboard loaded successfully");
    console.log("========================================");

    setTimeout(() => {
        showToast("Welcome to Dashboard", false);
    }, 1000);
}

// ========================================
// INITIALIZE ON PAGE LOAD
// ========================================
document.addEventListener('DOMContentLoaded', loadDashboard);