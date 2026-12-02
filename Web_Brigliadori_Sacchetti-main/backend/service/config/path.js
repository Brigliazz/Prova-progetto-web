const os = require('os');
const path = require('path');

// Radice del backend (cartella service)
const ROOT_DIR = path.resolve(__dirname, '../');

// Su Vercel il filesystem è in sola lettura tranne la cartella temporanea
const WRITABLE_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'homelog') : ROOT_DIR;

module.exports = {
    ROOT: ROOT_DIR,
    // Percorso verso la cartella public del frontend (minuscolo: funziona anche su Linux)
    PUBLIC_PATH: path.resolve(ROOT_DIR, '../../frontend/public'),
    // Sottocartella per i file caricati (scontrini)
    UPLOADS_PATH: path.resolve(WRITABLE_DIR, 'uploads'),
    // Dove Tesseract salva i dati della lingua scaricati (ita.traineddata)
    TESSERACT_CACHE_PATH: WRITABLE_DIR
};
