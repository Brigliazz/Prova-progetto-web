const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const paths = require('../../config/path');
const ocrController = require('../controllers/ocrController');

// Garantisce che la cartella uploads esista
fs.mkdirSync(paths.UPLOADS_PATH, { recursive: true });

// Configurazione dello storage di Multer per MANTENERE L'ESTENSIONE (.png, .jpg, ecc.)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, paths.UPLOADS_PATH);
    },
    filename: (req, file, cb) => {
        // Prende l'estensione originale (.png, .jpg, .jpeg)
        const ext = path.extname(file.originalname).toLowerCase();
        // Genera un nome univoco salvaguardando l'estensione
        const uniqueName = `receipt-${Date.now()}${ext}`;
        cb(null, uniqueName);
    }
});

// Solo immagini: Tesseract non legge i PDF
const ALLOWED_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tif', '.tiff'];

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // max 10 MB
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, ALLOWED_EXT.includes(ext)); // false = file scartato, req.file resta vuoto
    }
});

// Rotta POST per analizzare lo scontrino
router.post('/scan', upload.single('receipt'), ocrController.scanReceipt);

module.exports = router;