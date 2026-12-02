// Configurazione Cloudinary per il caricamento degli scontrini in cloud.
// Le immagini vengono salvate nella cartella "homelog/receipts" su Cloudinary.
const { v2: cloudinary } = require('cloudinary');
const env = require('./env');

cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET
});

// Carica un file su Cloudinary e restituisce l'URL sicuro
async function uploadToCloudinary(filePath) {
    const result = await cloudinary.uploader.upload(filePath, {
        folder: 'homelog/receipts',
        resource_type: 'image'
    });
    return {
        url: result.secure_url,
        publicId: result.public_id
    };
}

// Elimina un'immagine da Cloudinary dato il suo public_id
async function deleteFromCloudinary(publicId) {
    if (!publicId) return;
    await cloudinary.uploader.destroy(publicId);
}

module.exports = { cloudinary, uploadToCloudinary, deleteFromCloudinary };
