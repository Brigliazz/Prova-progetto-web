const { createWorker } = require('tesseract.js');
const { uploadToCloudinary } = require('../../config/cloudinary');
const { parseReceipt } = require('../utils/receiptParser');
const fs = require('fs');
const paths = require('../../config/path');

exports.scanReceipt = async (req, res) => {
    let worker;
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Carica un file immagine valido (png, jpg, webp...)' });
        }

        // 1. Carica l'immagine su Cloudinary
        const cloudResult = await uploadToCloudinary(req.file.path);

        // 2. OCR con Tesseract sul file locale (ancora presente sul disco)
        worker = await createWorker('ita', 1, {
            cachePath: paths.TESSERACT_CACHE_PATH,
            logger: () => {}
        });

        const ret = await worker.recognize(req.file.path);
        const rawText = ret.data.text;

        console.log('--- TESTO ESTRATTO DALL\'OCR ---');
        console.log(rawText);
        console.log('--------------------------------');

        // 3. Elimina il file temporaneo locale (ora è su Cloudinary)
        fs.unlink(req.file.path, () => {});

        // 4. Analisi di data e prezzo dello scontrino
        const { detectedDate, detectedPrice } = parseReceipt(rawText);

        res.json({
            success: true,
            filePath: cloudResult.url,          // URL Cloudinary
            cloudinaryId: cloudResult.publicId,  // public_id per eventuale eliminazione
            extractedText: rawText,
            detectedDate,
            detectedPrice
        });
    } catch (err) {
        console.error('Errore durante la scansione:', err);
        // Elimina il file temporaneo anche in caso di errore
        if (req.file?.path) fs.unlink(req.file.path, () => {});
        res.status(500).json({ error: 'Errore nell\'analisi dell\'immagine' });
    } finally {
        if (worker) {
            await worker.terminate();
        }
    }
};
