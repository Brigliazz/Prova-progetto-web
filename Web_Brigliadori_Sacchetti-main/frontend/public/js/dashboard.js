let currentUploadedFilePath = null; // URL Cloudinary dell'ultimo allegato caricato
let currentCloudinaryId = null;     // public_id Cloudinary dell'allegato
let allAssets = [];                 // Cache dei beni per i filtri

document.addEventListener('DOMContentLoaded', () => {
    loadAssets();
    checkAlerts();
});

// fetch che rimanda al login se la sessione è scaduta o assente (401)
async function apiFetch(url, options) {
    const res = await fetch(url, options);
    if (res.status === 401) {
        window.location.href = '/api/v1/login';
        throw new Error('Non autenticato');
    }
    return res;
}

// ---------- Utility ----------

// Evita l'iniezione di HTML (XSS) quando si inseriscono testi dell'utente in innerHTML
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

// Data odierna locale in formato YYYY-MM-DD (toISOString usa UTC e può sbagliare giorno)
function todayYMD() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysYMD(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isDateExpiringSoon(dateStr) {
    return dateStr >= todayYMD() && dateStr <= addDaysYMD(30);
}

function formatPrice(p) {
    return p === null || p === undefined ? '' : Number(p).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

// ---------- Inventario ----------

async function loadAssets() {
    try {
        const res = await apiFetch('/api/v1/assets');
        if (!res.ok) throw new Error();
        allAssets = await res.json();
        filterAssets(); // rispetta ricerca e filtri correnti
    } catch {
        document.getElementById('assetList').innerHTML =
            '<p style="color: var(--accent-danger);">Impossibile caricare i beni. Il server è attivo?</p>';
    }
}

function renderAssets(assets) {
    const list = document.getElementById('assetList');
    list.innerHTML = ''; // svuota prima di ridisegnare (evita schede duplicate)

    if (assets.length === 0) {
        list.innerHTML = '<p style="color: var(--text-muted);">Nessun bene trovato.</p>';
        return;
    }

    const today = todayYMD();

    assets.forEach(item => {
        const card = document.createElement('div');
        const isExpiring = isDateExpiringSoon(item.warrantyExpiration);
        const isExpired = item.warrantyExpiration < today;

        card.className = `asset-card ${isExpiring ? 'expiring' : ''}`;

        let statusBadge = `<div class="asset-badge">Scadenza: ${escapeHtml(item.warrantyExpiration)}</div>`;
        if (isExpired) {
            statusBadge = `<div class="asset-badge" style="background:rgba(255,71,87,0.1); color:var(--accent-danger);">SCADUTO (${escapeHtml(item.warrantyExpiration)})</div>`;
        }

        const attachmentBtn = item.attachment
            ? `<a href="${escapeHtml(item.attachment)}" target="_blank" rel="noopener" style="color:var(--accent-neon); font-size:0.8rem; text-decoration:none; margin-top:5px; display:inline-block;">📄 Vedi Scontrino</a>`
            : '';

        const priceText = formatPrice(item.price);

        card.innerHTML = `
            <div class="asset-info">
                <h3>${escapeHtml(item.name)}</h3>
                <div class="meta">Marca: ${escapeHtml(item.brand)} · ${escapeHtml(item.category || 'Altro')}${priceText ? ' · ' + escapeHtml(priceText) : ''}</div>
                ${statusBadge}
                <div>${attachmentBtn}</div>
            </div>
            <button class="btn-delete" onclick="deleteAsset(${Number(item.id)})" title="Elimina">✕</button>
        `;
        list.appendChild(card);
    });
}

// Filtra in tempo reale per testo, stato e categoria
function filterAssets() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filterValue = document.getElementById('filterSelect').value;
    const categoryValue = document.getElementById('categoryFilterSelect').value;
    const today = todayYMD();

    const filtered = allAssets.filter(item => {
        const matchesSearch = (item.name || '').toLowerCase().includes(searchTerm) ||
                              (item.brand || '').toLowerCase().includes(searchTerm);

        const isExpiring = isDateExpiringSoon(item.warrantyExpiration);
        const isExpired = item.warrantyExpiration < today;

        let matchesFilter = true;
        if (filterValue === 'ACTIVE') matchesFilter = !isExpired;
        if (filterValue === 'EXPIRING') matchesFilter = isExpiring;
        if (filterValue === 'EXPIRED') matchesFilter = isExpired;

        const matchesCategory = categoryValue === 'ALL' || item.category === categoryValue;

        return matchesSearch && matchesFilter && matchesCategory;
    });

    renderAssets(filtered);
}

// ---------- OCR ----------

function setAttachmentInfo(text) {
    const el = document.getElementById('attachmentInfo');
    el.textContent = text || '';
    el.style.display = text ? 'block' : 'none';
}

async function uploadReceipt() {
    const fileInput = document.getElementById('receiptFile');
    const btn = document.getElementById('scanBtn');

    if (!fileInput.files[0]) return alert('Seleziona un file');

    const formData = new FormData();
    formData.append('receipt', fileInput.files[0]);

    const originalLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Analisi in corso...';

    try {
        const res = await apiFetch('/api/v1/ocr/scan', { method: 'POST', body: formData });
        const result = await res.json();

        if (!res.ok || !result.success) {
            throw new Error(result.error || 'Analisi non riuscita');
        }

        currentUploadedFilePath = result.filePath;
        currentCloudinaryId = result.cloudinaryId || null;

        // Data rilevata (GG/MM/AAAA) -> input date (AAAA-MM-GG), solo se valida
        if (result.detectedDate) {
            const [dd, mm, yyyy] = result.detectedDate.split('/');
            if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
                document.getElementById('purchaseDate').value = `${yyyy}-${mm}-${dd}`;
            }
        }

        // Prezzo rilevato
        if (result.detectedPrice) {
            document.getElementById('price').value = result.detectedPrice;
        }

        const foundLabels = [];
        if (result.detectedDate) foundLabels.push('data');
        if (result.detectedPrice) foundLabels.push('prezzo');

        setAttachmentInfo(`📎 Scontrino allegato${foundLabels.length ? ' (rilevati: ' + foundLabels.join(', ') + ')' : ' (nessun dato rilevato, compila a mano)'}`);
    } catch (err) {
        alert('Errore: ' + err.message);
    } finally {
        btn.disabled = false;
        btn.textContent = originalLabel;
    }
}

// ---------- Form ----------

document.getElementById('assetForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;

    const body = {
        name: document.getElementById('name').value,
        brand: document.getElementById('brand').value,
        category: document.getElementById('category').value,
        price: document.getElementById('price').value,
        purchaseDate: document.getElementById('purchaseDate').value,
        warrantyMonths: document.getElementById('warrantyMonths').value,
        attachment: currentUploadedFilePath,
        cloudinaryId: currentCloudinaryId
    };

    try {
        const res = await apiFetch('/api/v1/assets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || 'Salvataggio non riuscito');
        }

        // Reset solo se il salvataggio è andato a buon fine
        currentUploadedFilePath = null;
        currentCloudinaryId = null;
        setAttachmentInfo('');
        document.getElementById('receiptFile').value = '';
        form.reset();
        await loadAssets();
        checkAlerts();
    } catch (err) {
        alert('Errore: ' + err.message);
    }
});

async function deleteAsset(id) {
    if (!confirm('Eliminare questo bene e il relativo scontrino?')) return;
    try {
        const res = await apiFetch(`/api/v1/assets/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error();
    } catch {
        alert('Eliminazione non riuscita');
    }
    await loadAssets();
    checkAlerts();
}

// ---------- Banner allerte ----------

async function checkAlerts() {
    const banner = document.getElementById('alertBanner');
    const list = document.getElementById('alertList');

    try {
        const res = await apiFetch('/api/v1/assets/alerts');
        const alerts = await res.json();

        if (alerts.length > 0) {
            banner.style.display = 'block';
            list.innerHTML = '';
            alerts.forEach(item => {
                const li = document.createElement('li');
                li.innerHTML = `<b>${escapeHtml(item.name)}</b> - Scade il ${escapeHtml(item.warrantyExpiration)}`;
                list.appendChild(li);
            });
        } else {
            banner.style.display = 'none';
        }
    } catch {
        banner.style.display = 'none';
    }
}