// Valori fissi del servizio, in un solo posto
module.exports = {
    TYPES: ['Manutenzione ordinaria', 'Riparazione', 'Sostituzione', 'Ispezione / Controllo', 'Altro'],
    DEFAULT_TYPE: 'Altro',

    // Ambiti: i primi tre sono sempre disponibili, gli altri li crea l'utente
    DEFAULT_AREAS: ['Casa', 'Giardino', 'Auto'],
    DEFAULT_AREA: 'Casa',
    MAX_ASSETS_PER_INTERVENTION: 20,
    MAX_AREA_NAME: 30,
    MAX_CUSTOM_AREAS: 20,

    MAX_TITLE: 100,
    MAX_PROVIDER: 100,
    MAX_NOTES: 1000,
    YMD_REGEX: /^\d{4}-\d{2}-\d{2}$/
};
