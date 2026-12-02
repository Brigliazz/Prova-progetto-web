const {
    findAssetsByOwner,
    findAssetByIdAndOwner,
    insertAsset,
    deleteAssetByIdAndOwner,
    addMaintenanceToAsset
} = require('../utils/storage');
const { isExpiringSoon, addMonthsYMD, todayYMD } = require('../utils/dates');
const { validateAsset, validateMaintenance } = require('../utils/validateAsset');
const { removeUpload } = require('../utils/uploads');
const { ALERT_DAYS } = require('../utils/constants');

// Ogni funzione lavora solo sui beni dell'utente loggato (req.userId, messo dal gateway).
// Gli errori del database vengono gestiti dal gestore errori in server.js (risposta 500).

exports.getAllAssets = async (req, res) => {
    res.json(await findAssetsByOwner(req.userId));
};

exports.addAsset = async (req, res) => {
    const { error, value } = validateAsset(req.body);
    if (error) return res.status(400).json({ error });

    const { months, ...data } = value;

    const newAsset = {
        id: Date.now(),
        ownerId: req.userId,
        ...data,
        warrantyExpiration: addMonthsYMD(data.purchaseDate, months),
        maintenances: [],
        createdAt: new Date().toISOString()
    };

    await insertAsset(newAsset);
    res.status(201).json(newAsset);
};

// Registra un intervento di manutenzione su un bene
exports.addMaintenance = async (req, res) => {
    const id = parseInt(req.params.id, 10);

    const { error, value } = validateMaintenance(req.body);
    if (error) return res.status(400).json({ error });

    const found = await addMaintenanceToAsset(id, req.userId, {
        id: Date.now(),
        date: value.date || todayYMD(),
        description: value.description,
        cost: value.cost
    });
    if (!found) return res.status(404).json({ error: 'Bene non trovato' });

    const asset = await findAssetByIdAndOwner(id, req.userId);
    res.json({ success: true, asset });
};

exports.deleteAsset = async (req, res) => {
    const id = parseInt(req.params.id, 10);

    const asset = await findAssetByIdAndOwner(id, req.userId);
    if (!asset) return res.status(404).json({ error: 'Bene non trovato' });

    await deleteAssetByIdAndOwner(id, req.userId);
    // Elimina lo scontrino da Cloudinary (usa cloudinaryId)
    await removeUpload(asset.cloudinaryId);

    res.json({ success: true, message: 'Elemento rimosso' });
};

exports.getAlerts = async (req, res) => {
    const mine = await findAssetsByOwner(req.userId);
    res.json(mine.filter(item => isExpiringSoon(item.warrantyExpiration, ALERT_DAYS)));
};
