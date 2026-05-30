function toggleAuth() {
    document.getElementById('login-card').classList.toggle('hidden');
    document.getElementById('register-card').classList.toggle('hidden');
    document.getElementById('login-error').style.display = 'none';
    document.getElementById('reg-error').style.display = 'none';
}

if (document.getElementById('login-form')) {
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;
        const err = document.getElementById('login-error');
        
        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();
            if (res.ok) {
                localStorage.setItem('user', JSON.stringify({username: data.username, role: data.role}));
                window.location.href = 'dashboard.html';
            } else {
                err.textContent = data.message || 'Invalid credentials';
                err.style.color = 'var(--danger)';
                err.style.display = 'block';
            }
        } catch (error) {
            err.textContent = "Server error or unable to connect";
            err.style.color = 'var(--danger)';
            err.style.display = 'block';
        }
    });

    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('reg-username').value;
        const password = document.getElementById('reg-password').value;
        const role = document.getElementById('reg-role').value;
        const contactInfo = document.getElementById('reg-contact').value;
        const err = document.getElementById('reg-error');

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, role, contactInfo })
            });
            const data = await res.json();
            if (res.ok) {
                toggleAuth();
                document.getElementById('login-username').value = username;
                document.getElementById('login-password').value = password;
                const loginErr = document.getElementById('login-error');
                loginErr.textContent = "Registration successful! Please login.";
                loginErr.style.color = "var(--success)";
                loginErr.style.display = 'block';
            } else {
                err.textContent = data.message || 'Registration failed';
                err.style.display = 'block';
            }
        } catch (error) {
            err.textContent = "Server error or unable to connect";
            err.style.display = 'block';
        }
    });
}

async function initDashboard() {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
        window.location.href = 'index.html';
        return;
    }
    const user = JSON.parse(userStr);
    document.getElementById('user-info').innerHTML = `<b>${user.username}</b> (${user.role})`;
    
    if (user.role === 'ADMIN') {
        document.getElementById('add-stock-btn').style.display = 'inline-block';
    }

    await loadStock();
    await loadRequests(user.role);

    document.getElementById('stock-form').addEventListener('submit', handleStockUpdate);
    document.getElementById('request-form').addEventListener('submit', handleNewRequest);
}

async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

async function loadStock() {
    const res = await fetch('/api/stock');
    if(!res.ok) return;
    const data = await res.json();
    const container = document.getElementById('stock-container');
    container.innerHTML = '';
    
    const allGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    const stockMap = {};
    allGroups.forEach(g => stockMap[g] = 0);
    
    data.forEach(item => { stockMap[item.bloodGroup] = item.units; });
    
    for (const bg in stockMap) {
        container.innerHTML += `
            <div class="stock-item">
                <div class="stock-bg">${bg}</div>
                <div class="stock-units">${stockMap[bg]} Units</div>
            </div>
        `;
    }
}

async function loadRequests(role) {
    const res = await fetch('/api/requests');
    if(!res.ok) return;
    const data = await res.json();
    const container = document.getElementById('requests-container');
    container.innerHTML = '';

    if (data.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted)">No requests found.</p>';
        return;
    }

    data.reverse().forEach(req => {
        let actions = '';
        if (role === 'ADMIN' && req.status === 'PENDING') {
            actions = `
                <div class="req-actions">
                    <button class="btn small-btn primary-btn" onclick="approveRequest(${req.id})">Approve</button>
                    <button class="btn small-btn" style="border:1px solid var(--danger); color:var(--danger); background:transparent;" onclick="rejectRequest(${req.id})">Reject</button>
                </div>
            `;
        }
        
        container.innerHTML += `
            <div class="request-item">
                <div class="req-info">
                    <h4>${req.bloodGroup} - ${req.units} Units</h4>
                    <p>Requested by: ${req.requestedBy ? req.requestedBy.username : 'Unknown'} (${req.requestedBy ? req.requestedBy.role : 'Unknown'})</p>
                </div>
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <span class="req-status status-${req.status}">${req.status}</span>
                    ${actions}
                </div>
            </div>
        `;
    });
}

function showStockModal() { document.getElementById('stock-modal').classList.remove('hidden'); }
function showRequestModal() { document.getElementById('request-modal').classList.remove('hidden'); }
function hideModals() { 
    document.getElementById('stock-modal').classList.add('hidden'); 
    document.getElementById('request-modal').classList.add('hidden'); 
}

async function handleStockUpdate(e) {
    e.preventDefault();
    const bg = document.getElementById('stock-bg').value;
    const units = document.getElementById('stock-units').value;
    
    const res = await fetch('/api/stock/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bloodGroup: bg, units: parseInt(units) })
    });
    
    if (res.ok) {
        hideModals();
        e.target.reset();
        await loadStock();
    } else {
        const d = await res.json();
        alert(d.message);
    }
}

async function handleNewRequest(e) {
    e.preventDefault();
    const bg = document.getElementById('req-bg').value;
    const units = document.getElementById('req-units').value;
    
    const res = await fetch('/api/requests/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bloodGroup: bg, units: parseInt(units) })
    });
    
    if (res.ok) {
        hideModals();
        e.target.reset();
        const user = JSON.parse(localStorage.getItem('user'));
        await loadRequests(user.role);
    } else {
        const d = await res.json();
        alert(d.message);
    }
}

async function approveRequest(id) {
    const res = await fetch('/api/requests/' + id + '/approve', { method: 'POST' });
    if (res.ok) {
        const user = JSON.parse(localStorage.getItem('user'));
        await loadStock();
        await loadRequests(user.role);
    } else {
        const d = await res.json();
        alert(d.message);
    }
}

async function rejectRequest(id) {
    const res = await fetch('/api/requests/' + id + '/reject', { method: 'POST' });
    if (res.ok) {
        const user = JSON.parse(localStorage.getItem('user'));
        await loadRequests(user.role);
    } else {
        const d = await res.json();
        alert(d.message);
    }
}
