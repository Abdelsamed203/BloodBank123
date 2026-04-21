// ========================================
// AUTHENTICATION SERVICE
// ========================================

const AUTH_API = "/api/Auth";

// ========================================
// SHOW TOAST MESSAGE
// ========================================
function showToast(message, isError = false) {
    const existingToast = document.querySelector('.toast-message');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-message';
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
// LOGIN FUNCTION
// ========================================
async function login() {
    const email = document.getElementById('user_email').value;
    const password = document.getElementById('user_password').value;

    if (!email || !password) {
        showToast("Please enter email and password", true);
        return;
    }

    console.log("🔐 Attempting login for:", email);

    try {
        const response = await fetch(`${AUTH_API}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        console.log("📥 Response status:", response.status);

        const responseText = await response.text();
        console.log("📥 Raw response:", responseText);

        if (!response.ok) {
            if (responseText === "Invalid email or password" || responseText.includes("Invalid")) {
                showToast("Invalid email or password", true);
            } else {
                showToast(`Login failed: ${responseText || response.status}`, true);
            }
            return;
        }

        let result;
        try {
            result = JSON.parse(responseText);
        } catch (e) {
            console.error("Failed to parse JSON:", e);
            showToast("Server returned invalid response", true);
            return;
        }

        console.log("✅ Login response:", result);

        if (result.token) {
            localStorage.setItem('token', result.token);
        } else {
            showToast("No token received from server", true);
            return;
        }

        const userData = {
            id: result.id,
            name: result.name || email.split('@')[0],
            email: result.email || email,
            role: result.role || "Admin",
            createdAt: result.createdAt
        };

        localStorage.setItem('user', JSON.stringify(userData));
        console.log("✅ User data saved:", userData);

        showToast("Login successful! Redirecting...", false);

        // Redirect to dashboard only after successful login
        window.location.href = 'dashboard.html';

    } catch (error) {
        console.error("❌ Connection error:", error);
        showToast("Cannot connect to server. Please check if API is running on https://localhost:7074", true);
    }
}

// ========================================
// REGISTER FUNCTION
// ========================================
async function register() {
    const name = document.getElementById('user_name').value;
    const email = document.getElementById('user_email').value;
    const password = document.getElementById('user_password').value;
    const confirmPassword = document.getElementById('user_confirm_password').value;

    if (!name || !email || !password) {
        showToast("Please fill all fields", true);
        return;
    }

    if (password !== confirmPassword) {
        showToast("Passwords do not match", true);
        return;
    }

    if (password.length < 6) {
        showToast("Password must be at least 6 characters", true);
        return;
    }

    console.log("📝 Attempting registration for:", email);

    try {
        const response = await fetch(`${AUTH_API}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email, password })
        });

        const result = await response.json();
        console.log("📥 Register response:", result);

        if (response.ok) {
            showToast(result.message || "Registration successful! Please login.", false);
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        } else {
            showToast(result.message || "Registration failed", true);
        }
    } catch (error) {
        console.error("❌ Connection error:", error);
        showToast("Cannot connect to server. Please check if API is running.", true);
    }
}

// ========================================
// CHECK IF USER IS ALREADY LOGGED IN
// ========================================
function checkAuth() {
    const token = localStorage.getItem('token');
    const currentPage = window.location.pathname.split('/').pop();

    console.log("🔍 Checking auth - Token exists:", !!token);
    console.log("🔍 Current page:", currentPage);

    // If on dashboard and no token, redirect to login
    if (currentPage === 'dashboard.html' && !token) {
        console.log("❌ No token, redirecting to login");
        window.location.href = 'index.html';
        return false;
    }

    // DO NOT auto-redirect from login page to dashboard
    // User must click the login button manually

    return !!token;
}

// ========================================
// LOGOUT FUNCTION
// ========================================
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('lastLogin');
    window.location.href = 'index.html';
}

// ========================================
// GET CURRENT USER
// ========================================
function getCurrentUser() {
    const user = localStorage.getItem('user');
    if (user) {
        try {
            return JSON.parse(user);
        } catch (e) {
            return null;
        }
    }
    return null;
}

// ========================================
// GET TOKEN
// ========================================
function getToken() {
    return localStorage.getItem('token');
}

// ========================================
// INITIALIZE PAGE
// ========================================
document.addEventListener('DOMContentLoaded', function () {
    console.log("Auth page loaded");
    checkAuth();

    // Add enter key handler for login
    const passwordField = document.getElementById('user_password');
    if (passwordField) {
        passwordField.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                login();
            }
        });
    }

    // Add enter key handler for register confirmation
    const confirmField = document.getElementById('user_confirm_password');
    if (confirmField) {
        confirmField.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                register();
            }
        });
    }
});