// Valori fissi del progetto, in un solo posto
module.exports = {
    CATEGORIES: ['Elettrodomestici', 'Impianti', 'Elettronica', 'Veicoli', 'Altro'],
    DEFAULT_CATEGORY: 'Altro',
    DEFAULT_BRAND: 'Generico',
    DEFAULT_WARRANTY_MONTHS: 24,
    ALERT_DAYS: 30,                 // giorni prima della scadenza in cui scatta l'avviso
    YMD_REGEX: /^\d{4}-\d{2}-\d{2}$/
};