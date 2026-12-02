// Validazione dei dati in ingresso. Ogni funzione restituisce { error } oppure { value }.
const {
    CATEGORIES, DEFAULT_CATEGORY, DEFAULT_BRAND, DEFAULT_WARRANTY_MONTHS, YMD_REGEX
} = require('./constants');

function validateAsset(body) {
    const { name, brand, purchaseDate, warrantyMonths, price, store, category, attachment, cloudinaryId } = body || {};

    if (!name || !String(name).trim()) {
        return { error: 'Il nome del prodotto è obbligatorio' };
    }
    if (!purchaseDate || !YMD_REGEX.test(purchaseDate) || isNaN(new Date(purchaseDate))) {
        return { error: 'Data di acquisto non valida (formato AAAA-MM-GG)' };
    }

    const months = warrantyMonths === undefined || warrantyMonths === ''
        ? DEFAULT_WARRANTY_MONTHS
        : parseInt(warrantyMonths, 10);
    if (isNaN(months) || months < 0) {
        return { error: 'Mesi di garanzia non validi' };
    }

    const numericPrice = price === undefined || price === null || price === '' ? null : parseFloat(price);
    if (numericPrice !== null && (isNaN(numericPrice) || numericPrice < 0)) {
        return { error: 'Prezzo non valido' };
    }

    return {
        value: {
            name: String(name).trim(),
            brand: (brand && String(brand).trim()) || DEFAULT_BRAND,
            category: CATEGORIES.includes(category) ? category : DEFAULT_CATEGORY,
            price: numericPrice,
            store: store || 'N/D',
            purchaseDate,
            months,
            attachment: attachment || null,
            cloudinaryId: cloudinaryId || null
        }
    };
}

function validateMaintenance(body) {
    const { date, description, cost } = body || {};

    if (!description || !String(description).trim()) {
        return { error: 'La descrizione è obbligatoria' };
    }
    const numericCost = cost === undefined || cost === '' ? 0 : parseFloat(cost);
    if (isNaN(numericCost) || numericCost < 0) {
        return { error: 'Costo non valido' };
    }

    return { value: { date, description: String(description).trim(), cost: numericCost } };
}

module.exports = { validateAsset, validateMaintenance };
