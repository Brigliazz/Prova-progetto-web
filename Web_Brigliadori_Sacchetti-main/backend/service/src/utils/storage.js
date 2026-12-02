// Accesso ai dati dei beni su MongoDB (collezione "assets").
// Prima qui si leggeva e riscriveva tutto data.json; ora ogni funzione fa una query mirata.
const { getDb } = require('../../config/db');

const assets = () => getDb().collection('assets');

// Nasconde il campo interno _id di MongoDB: il frontend usa il nostro campo "id"
const NO_MONGO_ID = { projection: { _id: 0 } };

// Beni di un utente
const findAssetsByOwner = (ownerId) =>
    assets().find({ ownerId }, NO_MONGO_ID).toArray();

// Un bene, solo se appartiene a quell'utente
const findAssetByIdAndOwner = (id, ownerId) =>
    assets().findOne({ id, ownerId }, NO_MONGO_ID);

const insertAsset = async (asset) => {
    await assets().insertOne({ ...asset }); // copia: insertOne aggiungerebbe _id all'oggetto
    return asset;
};

// true se il bene esisteva ed è stato eliminato
const deleteAssetByIdAndOwner = async (id, ownerId) => {
    const result = await assets().deleteOne({ id, ownerId });
    return result.deletedCount > 0;
};

// true se il bene esiste ed è dell'utente
const addMaintenanceToAsset = async (id, ownerId, maintenance) => {
    const result = await assets().updateOne({ id, ownerId }, { $push: { maintenances: maintenance } });
    return result.matchedCount > 0;
};

// true se lo scontrino è allegato a un bene di quell'utente
const ownsAttachment = async (ownerId, attachment) => {
    const count = await assets().countDocuments({ ownerId, attachment }, { limit: 1 });
    return count > 0;
};

// true se lo scontrino (URL Cloudinary) è allegato a un bene di quell'utente
const findAssetByAttachmentUrl = async (ownerId, fileName) => {
    // Cerca un bene il cui attachment contiene il nome del file
    return assets().findOne(
        { ownerId, attachment: { $regex: fileName } },
        NO_MONGO_ID
    );
};

// Tutti i beni di tutti gli utenti (solo per lo scheduler delle notifiche)
const findAllAssets = () => assets().find({}, NO_MONGO_ID).toArray();

module.exports = {
    findAssetsByOwner,
    findAssetByIdAndOwner,
    insertAsset,
    deleteAssetByIdAndOwner,
    addMaintenanceToAsset,
    ownsAttachment,
    findAssetByAttachmentUrl,
    findAllAssets
};