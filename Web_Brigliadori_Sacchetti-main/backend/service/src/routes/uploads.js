// Scontrini: ora le immagini sono su Cloudinary.
// Questa rotta verifica che l'utente sia il proprietario e poi fa redirect all'URL Cloudinary.
const express = require('express');
const router = express.Router();
const { findAssetByAttachmentUrl } = require('../utils/storage');

router.get('/:file', async (req, res) => {
    const fileName = req.params.file;

    // Cerca un bene dell'utente che abbia questo file come attachment
    const asset = await findAssetByAttachmentUrl(req.userId, fileName);

    if (!asset || !asset.attachment) {
        return res.status(404).json({ error: 'File non trovato' });
    }

    // Redirect all'URL Cloudinary
    res.redirect(asset.attachment);
});

module.exports = router;
