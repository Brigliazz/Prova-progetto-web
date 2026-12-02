const AUTH_BASE = '/api/v1/auth';

// Carica la navbar condivisa e poi mostra il profilo (Accedi / Nome + Esci)
async function loadNavbar() {
    const container = document.getElementById('navbar-placeholder');
    if (!container) return;

    try {
        const res = await fetch('/api/v1/components/navbar.html');
        if (res.ok) container.innerHTML = await res.text(); // HTML statico nostro, non dell'utente
    } catch (_) {}

    await initProfile();
}

function renderLoggedOut(container) {
    container.innerHTML = `
        <a href="${AUTH_BASE}/google" class="nav-profile-btn" title="Accedi con Google">
            <span class="profile-icon">👤</span>
            <span class="profile-name">Accedi</span>
        </a>
    `;
}

async function initProfile() {
    const container = document.querySelector('.navbar-profile');
    if (!container) return;

    try {
        const res = await fetch(`${AUTH_BASE}/me`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({ authenticated: false }));

        if (!res.ok || !data.authenticated) {
            renderLoggedOut(container);
            return;
        }

        container.innerHTML = `
            <div class="nav-user-box" style="display:flex; align-items:center; gap:10px;">
                <a href="#" class="nav-profile-btn" title="Profilo" style="pointer-events:none;">
                    <span class="profile-icon">👤</span>
                    <span class="profile-name"></span>
                </a>
                <a href="${AUTH_BASE}/logout" class="nav-logout-btn" title="Esci" style="color:#fff; text-decoration:none; font-size:0.85rem; opacity:0.8;">Esci</a>
            </div>
        `;
        // textContent: il nome arriva da Google, non va mai interpretato come HTML
        container.querySelector('.profile-name').textContent = data.firstName || 'Profilo';
    } catch (_) {
        renderLoggedOut(container);
    }
}

document.addEventListener('DOMContentLoaded', loadNavbar);