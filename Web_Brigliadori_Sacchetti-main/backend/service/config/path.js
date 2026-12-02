const path = require('path');

// Radice del backend (cartella service)
const ROOT_DIR = path.resolve(__dirname, '../');

module.exports = {
    ROOT: ROOT_DIR,
    // Percorso verso la cartella public del frontend (minuscolo: funziona anche su Linux)
    PUBLIC_PATH: path.resolve(ROOT_DIR, '../../frontend/public'),
    // Sottocartella per i file caricati (scontrini)
    UPLOADS_PATH: path.resolve(ROOT_DIR, 'uploads')
};