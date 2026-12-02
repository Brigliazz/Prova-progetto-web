// Validazione dei dati in ingresso. Restituisce { error } oppure { value }.
const {
    TYPES, DEFAULT_TYPE, DEFAULT_AREA, MAX_AREA_NAME, MAX_ASSETS_PER_INTERVENTION, MAX_TITLE, MAX_PROVIDER, MAX_NOTES, YMD_REGEX
} = require('./constants');
const { todayYMD, isRealYMD } = require('./dates');

function validateIntervention(body) {
    const { title, area, type, date, cost, provider, notes, assetId, assetIds } = body || {};

    if (!title || !String(title).trim()) {
        return { error: 'Il titolo dell\'intervento è obbligatorio' };
    }
    if (String(title).trim().length > MAX_TITLE) {
        return { error: `Il titolo può avere al massimo ${MAX_TITLE} caratteri` };
    }

    const areaName = area ? String(area).trim() : '';
    if (areaName.length > MAX_AREA_NAME) {
        return { error: 'Ambito non valido' };
    }

    if (!date || !YMD_REGEX.test(date) || !isRealYMD(date)) {
        return { error: 'Data non valida (formato AAAA-MM-GG)' };
    }
    if (date > todayYMD()) {
        return { error: 'La data dell\'intervento non può essere futura' };
    }

    const numericCost = cost === undefined || cost === null || cost === '' ? 0 : parseFloat(cost);
    if (isNaN(numericCost) || numericCost < 0) {
        return { error: 'Costo non valido' };
    }

    if (provider && String(provider).trim().length > MAX_PROVIDER) {
        return { error: `Il tecnico/ditta può avere al massimo ${MAX_PROVIDER} caratteri` };
    }
    if (notes && String(notes).trim().length > MAX_NOTES) {
        return { error: `Le note possono avere al massimo ${MAX_NOTES} caratteri` };
    }

    // Beni collegati: facoltativi, anche più di uno (lista di id interi, senza doppioni)
    let rawIds = [];
    if (Array.isArray(assetIds)) rawIds = assetIds;
    else if (assetId !== undefined && assetId !== null && assetId !== '') rawIds = [assetId]; // vecchio formato
    if (rawIds.length > MAX_ASSETS_PER_INTERVENTION) {
        return { error: `Puoi collegare al massimo ${MAX_ASSETS_PER_INTERVENTION} beni` };
    }
    const ids = [];
    for (const raw of rawIds) {
        const n = Number(raw);
        if (raw === '' || raw === null || !Number.isInteger(n)) return { error: 'Bene collegato non valido' };
        if (!ids.includes(n)) ids.push(n);
    }

    return {
        value: {
            title: String(title).trim(),
            area: areaName || DEFAULT_AREA,
            type: TYPES.includes(type) ? type : DEFAULT_TYPE,
            date,
            cost: numericCost,
            provider: (provider && String(provider).trim()) || '',
            notes: (notes && String(notes).trim()) || '',
            assetIds: ids
        }
    };
}

module.exports = { validateIntervention };
