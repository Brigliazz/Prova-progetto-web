/**
 * Parser per scontrini fiscali e fatture.
 * Estrae con precisione:
 * - Data di acquisto (detectedDate: GG/MM/AAAA)
 * - Prezzo totale (detectedPrice: stringa numerica es. "382.88")
 */

/**
 * 1. Estrazione Data (detectedDate: GG/MM/AAAA)
 */
function extractDate(text, lines) {
    const normalized = text.replace(/\s+/g, ' ');

    // Matcher flessibile per date tipo 01/09/2018, 01-09-18, 01.09.2018
    const dateRegex = /\b(\d{1,2})[\/\.-]\s*(\d{1,2})[\/\.-]\s*(\d{2,4})\b/g;
    const matches = [...normalized.matchAll(dateRegex)];

    const validDates = [];

    for (const match of matches) {
        const fullMatch = match[0];
        const day = parseInt(match[1], 10);
        const month = parseInt(match[2], 10);
        let yearStr = match[3];

        if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
            let fullYear = parseInt(yearStr, 10);
            if (yearStr.length === 2) {
                fullYear = fullYear <= 50 ? 2000 + fullYear : 1900 + fullYear;
            }
            // Anno plausibile per acquisti (2000 - 2099)
            if (fullYear >= 2000 && fullYear <= 2099) {
                const formatted = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${fullYear}`;
                
                // Controlla se la data è vicino a un'indicazione oraria (es. 12:25) o etichetta "DATA / DEL"
                const matchIndex = match.index;
                const context = normalized.substring(Math.max(0, matchIndex - 25), Math.min(normalized.length, matchIndex + fullMatch.length + 25));
                const hasTime = /\b\d{1,2}[:\.]\d{2}\b/.test(context);
                const hasDateLabel = /\b(?:DATA|DEL|EMESSO|IL)\b/i.test(context);

                validDates.push({
                    formatted,
                    score: (hasTime ? 10 : 0) + (hasDateLabel ? 5 : 0)
                });
            }
        }
    }

    if (validDates.length === 0) return null;

    // Ordina per rilevanza (presenza ora/etichetta)
    validDates.sort((a, b) => b.score - a.score);
    return validDates[0].formatted;
}

/**
 * 2. Estrazione Prezzo (detectedPrice: string es. "382.88")
 */
function extractPrice(text, lines) {
    const parseMatchedAmount = (intPart, decPart) => {
        const cleanInt = intPart.replace(/[\.,\s]/g, '');
        const full = `${cleanInt}.${decPart}`;
        const num = parseFloat(full);
        return isNaN(num) || num <= 0 ? null : num.toFixed(2);
    };

    // Priorità 1: Cerca righe con etichette di totale e importo esplicito
    // Es: "TOTALE EURO 382,88", "TOTALE COMPLESSIVO 12.50", "CORRISPETTIVO 45,00", "TOTALE DOVUTO: 1.450,00"
    const totalRegex = /(?:TOTALE|CORRISPETTIVO|IMPORTO\s+TOTALE|IMPORTO\s+DOVUTO|TOTALE\s+DOVUTO)\b[^\d\n\r]*€?\s*(\d{1,4}(?:[\.,]\d{3})*|\d+)[\.,](\d{2})\b/i;
    const totalMatch = text.match(totalRegex);
    if (totalMatch) {
        const parsed = parseMatchedAmount(totalMatch[1], totalMatch[2]);
        if (parsed) return parsed;
    }

    // Priorità 2: Pagamento (es. "Carta di Credito 382,88", "Bancomat 15,00", "Contanti 50,00", "Pagamento Elettronico")
    const paymentRegex = /(?:CARTA\s+DI\s+CREDITO|BANCOMAT|PAGAMENTO\s+ELETTRONICO|CARTA|POS|CONTANTI|VERSATO|PAGATO)\b[^\d\n\r]*€?\s*(\d{1,4}(?:[\.,]\d{3})*|\d+)[\.,](\d{2})\b/i;
    const paymentMatch = text.match(paymentRegex);
    if (paymentMatch) {
        const parsed = parseMatchedAmount(paymentMatch[1], paymentMatch[2]);
        if (parsed) return parsed;
    }

    // Priorità 3: Cerca se una riga contiene "TOTALE" o "CORRISPETTIVO" e l'importo si trova nella riga successiva
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/\b(?:TOTALE|CORRISPETTIVO|IMPORTO)\b/i.test(line)) {
            const inlineMatch = line.match(/(\d{1,4}(?:[\.,]\d{3})*|\d+)[\.,](\d{2})\b/);
            if (inlineMatch) {
                const parsed = parseMatchedAmount(inlineMatch[1], inlineMatch[2]);
                if (parsed) return parsed;
            }
            if (i + 1 < lines.length) {
                const nextLine = lines[i + 1];
                if (!/\bRESTO\b/i.test(nextLine)) {
                    const nextMatch = nextLine.match(/(\d{1,4}(?:[\.,]\d{3})*|\d+)[\.,](\d{2})\b/);
                    if (nextMatch) {
                        const parsed = parseMatchedAmount(nextMatch[1], nextMatch[2]);
                        if (parsed) return parsed;
                    }
                }
            }
        }
    }

    // Priorità 4: Prendi il prezzo massimo tra le righe escludendo sconti e resto
    let maxPrice = 0;
    for (const line of lines) {
        if (/\b(?:RESTO|SCONTO|SCONT|IVA|ALIQUOTA)\b/i.test(line)) continue;
        const lineMatch = line.match(/(\d{1,4}(?:[\.,]\d{3})*|\d+)[\.,](\d{2})\b/);
        if (lineMatch) {
            const parsed = parseFloat(`${lineMatch[1].replace(/[\.,\s]/g, '')}.${lineMatch[2]}`);
            if (!isNaN(parsed) && parsed > maxPrice && parsed < 100000) {
                maxPrice = parsed;
            }
        }
    }

    return maxPrice > 0 ? maxPrice.toFixed(2) : null;
}

/**
 * Funzione principale esportata: estrae solo prezzo e data
 */
function parseReceipt(rawText) {
    if (!rawText || typeof rawText !== 'string') {
        return {
            detectedDate: null,
            detectedPrice: null
        };
    }

    const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    const detectedDate = extractDate(rawText, lines);
    const detectedPrice = extractPrice(rawText, lines);

    return {
        detectedDate,
        detectedPrice
    };
}

module.exports = {
    parseReceipt,
    extractDate,
    extractPrice
};
