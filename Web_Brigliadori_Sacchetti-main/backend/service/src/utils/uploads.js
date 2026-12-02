// Gestione dei file caricati (scontrini).
// Ora gli scontrini sono su Cloudinary: l'eliminazione avviene tramite il public_id.
const { deleteFromCloudinary } = require('../../config/cloudinary');
const { logError } = require('./logger');

// Elimina uno scontrino da Cloudinary dato il cloudinaryId salvato nel bene
async function removeUpload(cloudinaryId) {
    if (!cloudinaryId) return;

    try {
        await deleteFromCloudinary(cloudinaryId);
    } catch (err) {
        logError('Impossibile eliminare allegato da Cloudinary:', err.message);
    }
}

module.exports = { removeUpload };
