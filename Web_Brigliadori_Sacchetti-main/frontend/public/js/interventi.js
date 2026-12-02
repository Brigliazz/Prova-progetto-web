const API_INTERVENTIONS = '/api/v1/interventions';
const API_ASSETS = '/api/v1/assets';
const API_AREAS = '/api/v1/interventions/areas';

// Stessi valori di constants.js nell'interventions-service
const TYPES = ['Manutenzione ordinaria', 'Riparazione', 'Sostituzione', 'Ispezione / Controllo', 'Altro'];

let allInterventions = []; // cache per i filtri
let allAssets = [];        // beni dell'utente, per i menu a tendina
let editingId = null;      // id dell'intervento in modifica (null = nuovo)

// Ambiti: quelli fissi sono sempre presenti, quelli personalizzati arrivano dal server
const DEFAULT_AREA = 'Casa';
let areas = { defaults: ['Casa', 'Giardino', 'Auto'], custom: [] };
let currentArea = 'ALL';   // scheda selezionata sopra il registro

// ---------- Utility ----------

// fetch che rimanda al login se la sessione è scaduta o assente (401)
async function apiFetch(url, options) {
    const res = await fetch(url, options);
    if (res.status === 401) {
        window.location.href = '/api/v1/login';
        throw new Error('Non autenticato');
    }
    return res;
}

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

function formatMoney(v) {
    return Number(v || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

// Beni di un intervento. Gli interventi salvati prima dei "beni multipli" hanno un solo bene
// (assetId/assetName) e nessun prezzo: li trattiamo come lista da un elemento.
function assetsOf(item) {
    if (Array.isArray(item.assets)) return item.assets;
    if (item.assetId !== null && item.assetId !== undefined) {
        return [{ id: item.assetId, name: item.assetName || 'Bene', price: null }];
    }
    return [];
}

// Totale = prezzo dei beni + costo dell'intervento (per i vecchi interventi è solo il costo)
function totalOf(item) {
    if (typeof item.total === 'number') return item.total;
    return Number(item.cost) || 0;
}

// Dettaglio dei prezzi: ogni bene, poi il costo dell'intervento, poi il totale
function breakdownHtml(item) {
    const rows = assetsOf(item).map(a => a.price === null || a.price === undefined
        ? `<div class="bd-row bd-none"><span>${escapeHtml(a.name)}</span><span>prezzo non indicato</span></div>`
        : `<div class="bd-row"><span>${escapeHtml(a.name)}</span><span>${escapeHtml(formatMoney(a.price))}</span></div>`);
    rows.push(`<div class="bd-row"><span>Intervento</span><span>${escapeHtml(formatMoney(item.cost))}</span></div>`);
    rows.push(`<div class="bd-row bd-total"><span>Totale</span><span>${escapeHtml(formatMoney(totalOf(item)))}</span></div>`);
    return rows.join('');
}

// "2026-11-18" -> "18/11/2026"
function formatDate(ymd) {
    if (!ymd) return '—';
    const [y, m, d] = ymd.split('-');
    return `${d}/${m}/${y}`;
}

function showFormMessage(text) {
    const el = document.getElementById('formMessage');
    el.textContent = text || '';
    el.style.display = text ? 'block' : 'none';
}

// ---------- Avvio ----------

document.addEventListener('DOMContentLoaded', async () => {
    fillTypeSelects();
    document.getElementById('date').value = todayYMD();
    document.getElementById('date').max = todayYMD();

    await loadAreas();
    await loadAssets();
    await loadInterventions();
});

function fillTypeSelects() {
    const formSelect = document.getElementById('type');
    const filterSelect = document.getElementById('typeFilter');
    TYPES.forEach(t => {
        formSelect.add(new Option(t, t));
        filterSelect.add(new Option(t, t));
    });
    formSelect.value = 'Altro';
}

// ---------- Ambiti ----------

// Gli interventi creati prima degli ambiti non hanno il campo: contano come "Casa"
const areaOf = (item) => item.area || DEFAULT_AREA;

async function loadAreas() {
    try {
        const res = await apiFetch(API_AREAS);
        if (!res.ok) throw new Error();
        areas = await res.json();
    } catch {
        // se il server non risponde restano gli ambiti fissi: la pagina funziona lo stesso
    }
    renderAreas();
}

// Ridisegna il menu del form e le schede sopra il registro
function renderAreas() {
    const select = document.getElementById('area');
    const previous = select.value;
    select.innerHTML = '';
    [...areas.defaults, ...areas.custom.map(a => a.name)].forEach(name => select.add(new Option(name, name)));
    select.value = [...select.options].some(o => o.value === previous) ? previous : DEFAULT_AREA;

    if (currentArea !== 'ALL' && ![...areas.defaults, ...areas.custom.map(a => a.name)].includes(currentArea)) {
        currentArea = 'ALL';
    }
    renderAreaTabs();
}

function renderAreaTabs() {
    const box = document.getElementById('areaTabs');
    box.innerHTML = '';

    const count = (name) => allInterventions.filter(i => name === 'ALL' || areaOf(i) === name).length;

    const makeTab = (value, label, removableId) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'area-tab' + (currentArea === value ? ' active' : '');

        const text = document.createElement('span');
        text.textContent = label; // textContent: il nome lo sceglie l'utente, non va interpretato come HTML
        const num = document.createElement('span');
        num.className = 'area-count';
        num.textContent = count(value);
        tab.append(text, num);

        tab.addEventListener('click', () => {
            currentArea = value;
            renderAreaTabs();
            filterInterventions();
            // nel form si propone l'ambito della scheda aperta (se non si sta modificando)
            if (editingId === null && value !== 'ALL') document.getElementById('area').value = value;
        });

        if (removableId !== undefined) {
            const x = document.createElement('span');
            x.className = 'area-remove';
            x.textContent = '✕';
            x.title = 'Elimina questo ambito';
            x.addEventListener('click', (e) => {
                e.stopPropagation(); // non selezionare la scheda mentre la si elimina
                deleteArea(removableId, label);
            });
            tab.append(x);
        }
        return tab;
    };

    box.append(makeTab('ALL', 'Tutti'));
    areas.defaults.forEach(name => box.append(makeTab(name, name)));
    areas.custom.forEach(a => box.append(makeTab(a.name, a.name, a.id)));
}

function toggleNewArea(show) {
    document.getElementById('newAreaRow').style.display = show ? 'flex' : 'none';
    if (show) document.getElementById('newAreaName').focus();
    else document.getElementById('newAreaName').value = '';
}

async function createArea() {
    const input = document.getElementById('newAreaName');
    const name = input.value.trim();
    if (!name) return;
    showFormMessage('');

    try {
        const res = await apiFetch(API_AREAS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Creazione ambito non riuscita');

        areas.custom.push({ id: data.id, name: data.name });
        renderAreas();
        document.getElementById('area').value = data.name; // lo seleziono subito nel form
        toggleNewArea(false);
    } catch (err) {
        showFormMessage(err.message);
    }
}

async function deleteArea(id, name) {
    if (!confirm(`Eliminare l'ambito "${name}"?`)) return;
    try {
        const res = await apiFetch(`${API_AREAS}/${id}`, { method: 'DELETE' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Eliminazione non riuscita');

        areas.custom = areas.custom.filter(a => a.id !== id);
        if (currentArea === name) currentArea = 'ALL';
        renderAreas();
        filterInterventions();
    } catch (err) {
        alert(err.message); // per esempio: ambito ancora usato da qualche intervento
    }
}

document.getElementById('addAreaToggle').addEventListener('click', () => toggleNewArea(true));
document.getElementById('newAreaCancel').addEventListener('click', () => toggleNewArea(false));
document.getElementById('newAreaSave').addEventListener('click', createArea);
document.getElementById('newAreaName').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); createArea(); } // Invio non deve inviare tutto il form
    if (e.key === 'Escape') toggleNewArea(false);
});

// ---------- Beni (solo per i menu a tendina) ----------

async function loadAssets() {
    try {
        const res = await apiFetch(API_ASSETS);
        if (!res.ok) throw new Error();
        allAssets = await res.json();
    } catch {
        allAssets = []; // la pagina funziona anche senza: si può registrare un intervento generico
    }

    const checks = document.getElementById('assetChecks');
    const filterSelect = document.getElementById('assetFilter');
    checks.innerHTML = '';

    if (allAssets.length === 0) {
        checks.innerHTML = '<p class="asset-checks-empty">Nessun bene registrato: l\'intervento sarà generico.</p>';
    }

    allAssets.forEach(a => {
        filterSelect.add(new Option(a.name, String(a.id)));

        const row = document.createElement('label');
        row.className = 'check-item';

        const box = document.createElement('input');
        box.type = 'checkbox';
        box.value = String(a.id);

        const name = document.createElement('span');
        name.className = 'check-name';
        name.textContent = a.name; // textContent: il nome lo sceglie l'utente

        const price = document.createElement('span');
        price.className = 'check-price';
        price.textContent = typeof a.price === 'number' ? formatMoney(a.price) : '';

        row.append(box, name, price);
        checks.appendChild(row);
    });
}

// Id dei beni spuntati nel form
const selectedAssetIds = () =>
    [...document.querySelectorAll('#assetChecks input[type="checkbox"]:checked')].map(b => Number(b.value));

function setSelectedAssets(ids) {
    document.querySelectorAll('#assetChecks input[type="checkbox"]').forEach(b => {
        b.checked = ids.includes(Number(b.value));
    });
}

// ---------- Registro ----------

async function loadInterventions() {
    try {
        const res = await apiFetch(API_INTERVENTIONS);
        if (!res.ok) throw new Error();
        allInterventions = await res.json();
        renderAreaTabs();      // aggiorna i conteggi per ambito
        filterInterventions(); // rispetta ricerca e filtri correnti
    } catch {
        document.getElementById('interventionList').innerHTML =
            '<p style="color: var(--accent-danger);">Impossibile caricare gli interventi. I servizi sono attivi?</p>';
    }
}

function renderInterventions(items) {
    const list = document.getElementById('interventionList');
    list.innerHTML = ''; // svuota prima di ridisegnare (evita schede duplicate)

    if (items.length === 0) {
        list.innerHTML = '<p style="color: var(--text-muted);">Nessun intervento trovato.</p>';
        return;
    }

    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'asset-card';

        const meta = [formatDate(item.date)];
        const linked = assetsOf(item);
        if (linked.length) meta.push(linked.map(a => escapeHtml(a.name)).join(', '));
        if (item.provider) meta.push(escapeHtml(item.provider));

        const notes = item.notes
            ? `<div class="intervention-notes">${escapeHtml(item.notes)}</div>`
            : '';

        card.innerHTML = `
            <div class="asset-info">
                <h3>${escapeHtml(item.title)}</h3>
                <div class="meta">${meta.join(' · ')}</div>
                <div>
                    <span class="area-badge">${escapeHtml(areaOf(item))}</span>
                    <span class="type-badge">${escapeHtml(item.type)}</span>
                    <span class="asset-badge">Totale ${escapeHtml(formatMoney(totalOf(item)))}</span>
                </div>
                <button type="button" class="link-btn card-toggle">Mostra di più</button>
                <div class="breakdown" style="display:none;">${breakdownHtml(item)}</div>
                ${notes}
            </div>
            <div class="card-actions">
                <button class="btn-edit" onclick="startEdit(${Number(item.id)})" title="Modifica">✎</button>
                <button class="btn-delete" onclick="deleteIntervention(${Number(item.id)})" title="Elimina">✕</button>
            </div>
        `;
        const toggle = card.querySelector('.card-toggle');
        const details = card.querySelector('.breakdown');
        toggle.addEventListener('click', () => {
            const open = details.style.display === 'none';
            details.style.display = open ? 'block' : 'none';
            toggle.textContent = open ? 'Mostra meno' : 'Mostra di più';
        });

        list.appendChild(card);
    });
}

// Filtra in tempo reale per testo, tipo e bene
function filterInterventions() {
    const term = document.getElementById('searchInput').value.toLowerCase();
    const typeValue = document.getElementById('typeFilter').value;
    const assetValue = document.getElementById('assetFilter').value;

    const filtered = allInterventions.filter(item => {
        const haystack = [item.title, assetsOf(item).map(a => a.name).join(' '), item.provider, item.notes]
            .map(v => (v || '').toLowerCase());
        const matchesSearch = haystack.some(v => v.includes(term));

        const matchesArea = currentArea === 'ALL' || areaOf(item) === currentArea;
        const matchesType = typeValue === 'ALL' || item.type === typeValue;

        let matchesAsset = true;
        if (assetValue === 'NONE') matchesAsset = assetsOf(item).length === 0;
        else if (assetValue !== 'ALL') matchesAsset = assetsOf(item).some(a => String(a.id) === assetValue);

        return matchesSearch && matchesArea && matchesType && matchesAsset;
    });

    renderInterventions(filtered);
    updateSummary(filtered);
}

// Il riepilogo segue i filtri: così si vede, per esempio, quanto è costata la caldaia
function updateSummary(items) {
    const total = items.reduce((sum, i) => sum + totalOf(i), 0);
    document.getElementById('sumCount').textContent = items.length;
    document.getElementById('sumCost').textContent = formatMoney(total);
}

['searchInput', 'typeFilter', 'assetFilter'].forEach(id => {
    document.getElementById(id).addEventListener('input', filterInterventions);
});

// ---------- Form: nuovo / modifica ----------

document.getElementById('notes').addEventListener('input', (e) => {
    document.getElementById('notesCount').textContent = e.target.value.length;
});

function resetForm() {
    editingId = null;
    document.getElementById('interventionForm').reset();
    document.getElementById('date').value = todayYMD();
    document.getElementById('type').value = 'Altro';
    // dopo un salvataggio si resta nell'ambito della scheda aperta
    document.getElementById('area').value = currentArea !== 'ALL' ? currentArea : DEFAULT_AREA;
    toggleNewArea(false);
    document.getElementById('notesCount').textContent = '0';
    document.getElementById('formTitle').textContent = 'Nuovo Intervento';
    document.getElementById('submitBtn').textContent = 'Registra Intervento';
    document.getElementById('editBanner').style.display = 'none';
    document.getElementById('cancelEditBtn').style.display = 'none';
    showFormMessage('');
}

function startEdit(id) {
    const item = allInterventions.find(i => i.id === id);
    if (!item) return;

    editingId = id;
    document.getElementById('title').value = item.title;
    document.getElementById('area').value = areaOf(item);
    document.getElementById('type').value = item.type;
    setSelectedAssets(assetsOf(item).map(a => Number(a.id)));
    document.getElementById('date').value = item.date;
    document.getElementById('cost').value = item.cost || '';
    document.getElementById('provider').value = item.provider || '';
    document.getElementById('notes').value = item.notes || '';
    document.getElementById('notesCount').textContent = (item.notes || '').length;

    document.getElementById('formTitle').textContent = 'Modifica Intervento';
    document.getElementById('submitBtn').textContent = 'Salva Modifiche';
    document.getElementById('editBanner').style.display = 'block';
    document.getElementById('cancelEditBtn').style.display = 'block';
    showFormMessage('');

    document.getElementById('title').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

document.getElementById('cancelEditBtn').addEventListener('click', resetForm);

// ---------- Esito del salvataggio ----------

function showSaveResult(item) {
    document.getElementById('saveResultTotal').textContent = formatMoney(totalOf(item));
    document.getElementById('saveResultDetails').innerHTML = breakdownHtml(item);
    document.getElementById('saveResultDetails').style.display = 'none';
    document.getElementById('saveResultToggle').textContent = 'Mostra di più';
    document.getElementById('saveResult').style.display = 'block';
    document.getElementById('saveResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

document.getElementById('saveResultToggle').addEventListener('click', () => {
    const details = document.getElementById('saveResultDetails');
    const open = details.style.display === 'none';
    details.style.display = open ? 'block' : 'none';
    document.getElementById('saveResultToggle').textContent = open ? 'Mostra meno' : 'Mostra di più';
});

document.getElementById('saveResultClose').addEventListener('click', () => {
    document.getElementById('saveResult').style.display = 'none';
});

document.getElementById('interventionForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showFormMessage('');

    const body = {
        title: document.getElementById('title').value,
        area: document.getElementById('area').value,
        type: document.getElementById('type').value,
        assetIds: selectedAssetIds(),
        date: document.getElementById('date').value,
        cost: document.getElementById('cost').value,
        provider: document.getElementById('provider').value,
        notes: document.getElementById('notes').value
    };

    const isEdit = editingId !== null;
    const url = isEdit ? `${API_INTERVENTIONS}/${editingId}` : API_INTERVENTIONS;

    const btn = document.getElementById('submitBtn');
    btn.disabled = true;

    try {
        const res = await apiFetch(url, {
            method: isEdit ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || 'Salvataggio non riuscito');
        }

        const saved = await res.json();

        // Reset solo se il salvataggio è andato a buon fine
        resetForm();
        showSaveResult(saved);
        await loadInterventions();
    } catch (err) {
        showFormMessage(err.message);
    } finally {
        btn.disabled = false;
    }
});

async function deleteIntervention(id) {
    if (!confirm('Eliminare questo intervento dal registro?')) return;
    try {
        const res = await apiFetch(`${API_INTERVENTIONS}/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error();
        if (editingId === id) resetForm();
    } catch {
        alert('Eliminazione non riuscita');
    }
    await loadInterventions();
}
