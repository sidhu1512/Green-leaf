window.LedgerApp = window.LedgerApp || {}; window.LedgerApp.Main = window.LedgerApp.Main || {}; window.LedgerApp.View = window.LedgerApp.View || {};
window.ReportsApp = window.ReportsApp || {};
window.InventoryApp = window.InventoryApp || {}; window.InventoryApp.Main = window.InventoryApp.Main || {}; window.InventoryApp.Cart = window.InventoryApp.Cart || {}; window.InventoryApp.Actions = window.InventoryApp.Actions || {}; window.InventoryApp.ListView = window.InventoryApp.ListView || {}; window.InventoryApp.BatchView = window.InventoryApp.BatchView || {};

const originalFetch = window.fetch;
window.fetch = async function(url, options = {}) {
    if (!url.includes('/api/auth/')) {
        const token = localStorage.getItem('jwt_token');
        if (!token) { window.location.href = 'login.html'; return Promise.reject("No Token"); }
        options.headers = options.headers || {};
        options.headers['Authorization'] = 'Bearer ' + token;
    }
    try {
        const response = await originalFetch(url, options);
        if (response.status === 401 && !url.includes('/auth/')) {
            localStorage.clear(); window.location.href = 'login.html'; return Promise.reject("Unauthorized");
        }
        return response;
    } catch (error) { throw error; }
};

window.showToast = function(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if(!container) {
        container = document.createElement('div'); container.id = 'toast-container'; container.className = 'toast-container'; document.body.appendChild(container);
    }
    const toast = document.createElement('div'); toast.className = `toast ${type}`;
    let icon = type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateY(-20px)'; setTimeout(() => toast.remove(), 300); }, 3000);
};

window.handleBackendError = async function(response) {
    try {
        const data = await response.json();
        let errorMsg = data.message || "An unexpected error occurred.";
        if(data.errors && typeof data.errors === 'object') errorMsg = Object.values(data.errors)[0];
        window.showError(errorMsg);
    } catch(e) { window.showError("Server returned invalid data."); }
};

window.showError = function(message) {
    const modal = document.getElementById('global-error-modal');
    if(modal) { document.getElementById('global-error-msg').innerHTML = message; modal.style.display = 'flex'; }
    else { alert("Error: " + message); }
};
window.closeErrorModal = function() { document.getElementById('global-error-modal').style.display = 'none'; };

window.logout = function() { if(confirm("Are you sure you want to log out?")) { localStorage.clear(); window.location.href = 'login.html'; } };

document.addEventListener('DOMContentLoaded', () => {
    document.body.insertAdjacentHTML('beforeend', `<div id="toast-container" class="toast-container"></div>
        <div id="global-error-modal" class="modal-overlay" style="z-index:9999;">
            <div class="modal-card" style="text-align:center; padding:30px;">
                <i class="fa-solid fa-triangle-exclamation" style="font-size: 3rem; color: var(--apple-red); margin-bottom: 15px;"></i>
                <h3 style="margin-bottom:10px;">Action Failed</h3>
                <div id="global-error-msg" style="color:var(--apple-muted); margin-bottom:20px;"></div>
                <button class="btn-submit" style="background:var(--apple-blue);" onclick="closeErrorModal()">Dismiss</button>
            </div>
        </div>
    `);

    document.body.addEventListener('click', (e) => {
        const toggleBtn = e.target.closest('#sidebar-toggle');
        const closeBtn = e.target.closest('#close-sidebar');
        const sidebar = document.getElementById('sidebar');

        if (toggleBtn) {
            e.stopPropagation();
            if(window.innerWidth <= 768) { sidebar.classList.toggle('active'); }
            else { document.body.classList.toggle('sidebar-collapsed'); }
            return;
        }

        if (closeBtn) {
            e.stopPropagation();
            if(window.innerWidth <= 768) { sidebar.classList.remove('active'); }
            else { document.body.classList.add('sidebar-collapsed'); }
            return;
        }

        if (window.innerWidth <= 768 && sidebar && sidebar.classList.contains('active')) {
            if (!sidebar.contains(e.target)) {
                sidebar.classList.remove('active');
            }
        }
    });

    const username = localStorage.getItem('username');
    if(username) {
        document.getElementById('display-username').innerText = username;
        document.getElementById('avatar-initial').innerText = username.charAt(0).toUpperCase();
    }
});

window.loadModule = async function(pageUrl, clickedElement = null) {
    if (clickedElement) {
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        clickedElement.classList.add('active');
        document.getElementById('page-title').innerText = clickedElement.querySelector('span').innerText;

        // Force Auto-Close on both Mobile & Desktop when navigating
        if (window.innerWidth <= 768) {
            document.getElementById('sidebar').classList.remove('active');
        } else {
            document.body.classList.add('sidebar-collapsed');
        }
    }

    const oldFab = document.getElementById('cart-fab'); if (oldFab) oldFab.remove();
    const contentArea = document.getElementById('content-area');
    contentArea.innerHTML = `<div style="text-align:center; padding-top:100px; color:var(--apple-muted);"><i class="fa-solid fa-circle-notch fa-spin fa-2x"></i></div>`;

    try {
        const response = await fetch(pageUrl);
        if (!response.ok) throw new Error();

        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        contentArea.innerHTML = '';
        contentArea.appendChild(doc.querySelector('.container'));
        doc.querySelectorAll('style').forEach(s => contentArea.appendChild(s));
        doc.querySelectorAll('.modal-overlay').forEach(overlay => contentArea.appendChild(overlay));

        setTimeout(() => {
            if (pageUrl.includes('ledger.html') && window.LedgerApp?.Main?.init) window.LedgerApp.Main.init();
            else if (pageUrl.includes('reports.html') && window.ReportsApp?.init) window.ReportsApp.init();
            else if (pageUrl.includes('inventory.html') && window.InventoryApp?.Main?.init) {
                window.InventoryApp.Main.init();
                if(window.InventoryApp?.Cart?.init) window.InventoryApp.Cart.init();
            }
            else if (pageUrl.includes('add-stock.html') && window.initAddStock) window.initAddStock();
        }, 50);

    } catch (e) {
        contentArea.innerHTML = '<div style="text-align:center; padding:50px; color:var(--apple-red);"><i class="fa-solid fa-triangle-exclamation fa-2x"></i><p>Failed to load view.</p></div>';
    }
};