// ── Constants & State ───────────────────────────────────────────────────────

const API_URL = '/api';
let currentUser = null;
let token = localStorage.getItem('token');
let chart = null;

// ── DOM Elements ────────────────────────────────────────────────────────────

const loginOverlay = document.getElementById('login-overlay');
const dashboardContainer = document.getElementById('dashboard-container');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');

const userNameElem = document.getElementById('user-name');
const userInitialsElem = document.getElementById('user-initials');
const todayDateElem = document.getElementById('today-date');

const statIncomeElem = document.getElementById('stat-income');
const statExpenseElem = document.getElementById('stat-expense');
const statBalanceElem = document.getElementById('stat-balance');
const recordsListElem = document.getElementById('records-list');

// ── Initialization ──────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide Icons
    lucide.createIcons();
    
    // Set date
    const now = new Date();
    todayDateElem.innerText = now.toLocaleDateString('fr-FR', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });

    if (token) {
        checkAuth();
    } else {
        showLogin();
    }

    // Sidebar Navigation
    document.getElementById('nav-dashboard').addEventListener('click', (e) => {
        e.preventDefault();
        switchView('dashboard');
    });

    document.getElementById('nav-revenus').addEventListener('click', (e) => {
        e.preventDefault();
        switchView('records', 'income');
    });

    document.getElementById('nav-depenses').addEventListener('click', (e) => {
        e.preventDefault();
        switchView('records', 'expense');
    });

    document.getElementById('nav-users').addEventListener('click', (e) => {
        e.preventDefault();
        switchView('users');
    });
});

// ── Auth Logic ───────────────────────────────────────────────────────────────

async function checkAuth() {
    try {
        const res = await fetch(`${API_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const data = await res.json();
            currentUser = data.data;
            showDashboard();
        } else {
            handleLogout();
        }
    } catch (err) {
        console.error('Auth check failed:', err);
        handleLogout();
    }
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.innerText = '';
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (res.ok) {
            token = data.data.token;
            currentUser = data.data.user;
            localStorage.setItem('token', token);
            showDashboard();
        } else {
            loginError.innerText = data.message || 'Échec de la connexion';
        }
    } catch (err) {
        loginError.innerText = 'Erreur serveur. Réessayez plus tard.';
    }
});

logoutBtn.addEventListener('click', handleLogout);

function handleLogout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('token');
    showLogin();
}

function showLogin() {
    loginOverlay.classList.remove('hidden');
    dashboardContainer.classList.add('hidden');
}

function showDashboard() {
    loginOverlay.classList.add('hidden');
    dashboardContainer.classList.remove('hidden');
    
    // Set user info
    userNameElem.innerText = currentUser.name;
    userInitialsElem.innerText = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase();
    
    // RBAC: Show/Hide Admin links
    const adminElements = document.querySelectorAll('.admin-only');
    adminElements.forEach(el => {
        if (currentUser.role === 'admin') {
            el.classList.remove('hidden');
        } else {
            el.classList.add('hidden');
        }
    });

    // Default to dashboard view
    switchView('dashboard');
}

// ── View Switching ──────────────────────────────────────────────────────────

function switchView(viewId, filterType = null) {
    const views = document.querySelectorAll('.view');
    const navLinks = document.querySelectorAll('#sidebar-nav a');
    const viewTitle = document.getElementById('view-title');

    // Hide all views
    views.forEach(v => v.classList.add('hidden'));
    navLinks.forEach(l => l.classList.remove('active'));

    // Show target view
    const targetView = document.getElementById(`view-${viewId}`);
    if (targetView) targetView.classList.remove('hidden');

    // Update Sidebar & Title
    if (viewId === 'dashboard') {
        document.getElementById('nav-dashboard').classList.add('active');
        viewTitle.innerText = 'Dashboard Overview';
        fetchSummary();
        fetchRecentRecords();
        fetchTrends();
    } 
    else if (viewId === 'records') {
        const navId = filterType === 'income' ? 'nav-revenus' : 'nav-depenses';
        document.getElementById(navId).classList.add('active');
        viewTitle.innerText = filterType === 'income' ? 'Gestion des Revenus' : 'Gestion des Dépenses';
        fetchAllRecords(filterType);
    }
    else if (viewId === 'users') {
        document.getElementById('nav-users').classList.add('active');
        viewTitle.innerText = 'Gestion des Utilisateurs';
        fetchUsers();
    }

    // Scroll to top
    window.scrollTo(0, 0);
}

// ── Data Fetching ───────────────────────────────────────────────────────────

async function fetchSummary() {
    try {
        const res = await fetch(`${API_URL}/dashboard/summary`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        
        if (res.ok) {
            const { total_income, total_expenses, net_balance } = json.data;
            
            animateValue(statIncomeElem, total_income);
            animateValue(statExpenseElem, total_expenses);
            animateValue(statBalanceElem, net_balance);
        }
    } catch (err) {
        console.error('Failed to fetch summary:', err);
    }
}

async function fetchRecentRecords() {
    try {
        const res = await fetch(`${API_URL}/dashboard/recent?limit=8`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        
        if (res.ok) {
            renderRecords(json.data);
        }
    } catch (err) {
        console.error('Failed to fetch records:', err);
    }
}

async function fetchTrends() {
    try {
        const res = await fetch(`${API_URL}/dashboard/trends/monthly`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.status === 403) {
            renderChart([]);
            return;
        }

        const json = await res.json();
        if (res.ok) {
            renderChart(json.data);
        }
    } catch (err) {
        console.error('Failed to fetch trends:', err);
    }
}

async function fetchUsers() {
    try {
        const res = await fetch(`${API_URL}/users`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (res.ok) renderUsersTable(json.data);
    } catch (err) {
        console.error('Failed to fetch users:', err);
    }
}

async function fetchAllRecords(typeFilter = null) {
    try {
        let url = `${API_URL}/records?limit=50`;
        if (typeFilter) url += `&type=${typeFilter}`;

        const res = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (res.ok) renderRecordsTable(json.data);
    } catch (err) {
        console.error('Failed to fetch records:', err);
    }
}

// ── UI Rendering Utils ──────────────────────────────────────────────────────

function animateValue(obj, value) {
    const formatter = new Intl.NumberFormat('fr-FR', { 
        style: 'currency', currency: 'EUR' 
    });
    obj.innerText = formatter.format(value);
}

function renderRecordsTable(records) {
    const tbody = document.getElementById('records-table-body');
    tbody.innerHTML = records.map(r => `
        <tr>
            <td>${new Date(r.date).toLocaleDateString('fr-FR')}</td>
            <td>${r.category}</td>
            <td>${r.description || '-'}</td>
            <td><span class="role-badge">${r.type}</span></td>
            <td class="record-amount ${r.type}">${r.amount.toLocaleString('fr-FR')} €</td>
            <td class="admin-only ${currentUser.role !== 'admin' ? 'hidden' : ''}">
                <button class="action-btn"><i data-lucide="edit-2"></i></button>
                <button class="action-btn delete"><i data-lucide="trash-2"></i></button>
            </td>
        </tr>
    `).join('');
    lucide.createIcons();
}

function renderUsersTable(users) {
    const tbody = document.getElementById('users-table-body');
    tbody.innerHTML = users.map(u => `
        <tr>
            <td>
                <div style="font-weight: 600;">${u.name}</div>
            </td>
            <td>${u.email}</td>
            <td><span class="role-badge">${u.role}</span></td>
            <td>
                <span class="status-badge ${u.is_active ? 'active' : 'inactive'}">
                    ${u.is_active ? 'Actif' : 'Inactif'}
                </span>
            </td>
            <td>
                <button class="action-btn"><i data-lucide="edit-2"></i></button>
                <button class="action-btn ${u.id === currentUser.id ? 'hidden' : ''}"><i data-lucide="power"></i></button>
            </td>
        </tr>
    `).join('');
    lucide.createIcons();
}

function renderChart(data) {
    if (chart) chart.destroy();

    const canvas = document.getElementById('trendsChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    if (!data || data.length === 0) {
        console.log('[Dashboard] No trend data to display');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.font = '14px Inter';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'center';
        ctx.fillText('Aucune donnée de tendance disponible', canvas.width / 2, canvas.height / 2);
        return;
    }

    console.log(`[Dashboard] Rendering chart with ${data.length} data points`);

    const labels = data.map(d => {
        const [y, m] = d.month.split('-');
        return new Date(y, m-1).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
    });

    // Create gradients
    const incomeGradient = ctx.createLinearGradient(0, 0, 0, 400);
    incomeGradient.addColorStop(0, 'rgba(16, 185, 129, 0.2)');
    incomeGradient.addColorStop(1, 'rgba(16, 185, 129, 0)');

    const expenseGradient = ctx.createLinearGradient(0, 0, 0, 400);
    expenseGradient.addColorStop(0, 'rgba(244, 63, 94, 0.2)');
    expenseGradient.addColorStop(1, 'rgba(244, 63, 94, 0)');

    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Revenus',
                    data: data.map(d => d.income),
                    borderColor: '#10b981',
                    backgroundColor: incomeGradient,
                    fill: true,
                    tension: 0.4,
                    borderWidth: 3,
                    pointRadius: 2,
                    pointHoverRadius: 5,
                    pointBackgroundColor: '#10b981',
                },
                {
                    label: 'Dépenses',
                    data: data.map(d => d.expenses),
                    borderColor: '#f43f5e',
                    backgroundColor: expenseGradient,
                    fill: true,
                    tension: 0.4,
                    borderWidth: 3,
                    pointRadius: 2,
                    pointHoverRadius: 5,
                    pointBackgroundColor: '#f43f5e',
                },
                {
                    label: 'Net',
                    data: data.map(d => d.net),
                    borderColor: '#6366f1',
                    borderDash: [5, 5],
                    fill: false,
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { 
                    display: false // We use our own legend in HTML
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleFont: { family: 'Inter', size: 13 },
                    bodyFont: { family: 'Inter', size: 12 },
                    padding: 12,
                    cornerRadius: 8,
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) label += ': ';
                            if (context.parsed.y !== null) {
                                label += new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(context.parsed.y);
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grace: '10%',
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { 
                        color: '#94a3b8', 
                        font: { family: 'Inter', size: 11 },
                        callback: (val) => val >= 1000 ? (val/1000) + 'k€' : val + '€'
                    }
                },
                x: {
                    grid: { display: false },
                    ticks: { 
                        color: '#94a3b8', 
                        font: { family: 'Inter', size: 11 },
                        autoSkip: true,
                        maxTicksLimit: 12
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index',
            }
        }
    });
}
