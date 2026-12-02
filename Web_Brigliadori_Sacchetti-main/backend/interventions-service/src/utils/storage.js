// Accesso ai dati su MongoDB (collezione "interventions").
// Stesso schema di lavoro di storage.js nel service dei beni: ogni funzione fa una query mirata
// e filtra SEMPRE per proprietario (ownerId).
const { getDb } = require('../../config/db');

const interventions = () => getDb().collection('interventions');

// Nasconde il campo interno _id di MongoDB: il frontend usa il nostro campo "id"
const NO_MONGO_ID = { projection: { _id: 0 } };

// Interventi di un utente, dal più recente. `extra` permette filtri aggiuntivi (es. { assetId }).
const findByOwner = (ownerId, extra = {}) =>
    interventions()
        .find({ ownerId, ...extra }, NO_MONGO_ID)
        .sort({ date: -1, id: -1 })
        .toArray();

const findByIdAndOwner = (id, ownerId) =>
    interventions().findOne({ id, ownerId }, NO_MONGO_ID);

const insertIntervention = async (item) => {
    await interventions().insertOne({ ...item }); // copia: insertOne aggiungerebbe _id all'oggetto
    return item;
};

// Restituisce l'intervento aggiornato, oppure null se non esiste / non è dell'utente
const updateByIdAndOwner = (id, ownerId, fields) =>
    interventions().findOneAndUpdate(
        { id, ownerId },
        // assetId/assetName sono i campi del vecchio formato (un solo bene): si tolgono alla modifica
        { $set: fields, $unset: { assetId: '', assetName: '' } },
        { returnDocument: 'after', ...NO_MONGO_ID }
    );

// true se l'intervento esisteva ed è stato eliminato
const deleteByIdAndOwner = async (id, ownerId) => {
    const result = await interventions().deleteOne({ id, ownerId });
    return result.deletedCount > 0;
};

// ---------- Ambiti personalizzati (collezione "intervention_areas") ----------

const areas = () => getDb().collection('intervention_areas');

const findAreasByOwner = (ownerId) =>
    areas().find({ ownerId }, NO_MONGO_ID).sort({ createdAt: 1 }).toArray();

// `key` = nome in minuscolo, per confrontare senza distinguere maiuscole
const findAreaByKey = (ownerId, key) =>
    areas().findOne({ ownerId, key }, NO_MONGO_ID);

const findAreaByIdAndOwner = (id, ownerId) =>
    areas().findOne({ id, ownerId }, NO_MONGO_ID);

const countAreasByOwner = (ownerId) => areas().countDocuments({ ownerId });

const insertArea = async (area) => {
    await areas().insertOne({ ...area });
    return area;
};

const deleteAreaByIdAndOwner = async (id, ownerId) => {
    const result = await areas().deleteOne({ id, ownerId });
    return result.deletedCount > 0;
};

// Quanti interventi dell'utente usano questo ambito (non si può eliminare un ambito in uso)
const countInterventionsInArea = (ownerId, area) =>
    interventions().countDocuments({ ownerId, area });

// SOLA LETTURA sulla collezione "assets" (gestita dal service dei beni):
// restituisce, tra gli id indicati, solo i beni che appartengono davvero all'utente
// (con nome e prezzo, che servono per il totale dell'intervento).
const findOwnedAssets = (ownerId, ids) =>
    getDb().collection('assets')
        .find({ ownerId, id: { $in: ids } }, { projection: { _id: 0, id: 1, name: 1, price: 1 } })
        .toArray();

module.exports = {
    findByOwner,
    findByIdAndOwner,
    insertIntervention,
    updateByIdAndOwner,
    deleteByIdAndOwner,
    findOwnedAssets,
    findAreasByOwner,
    findAreaByKey,
    findAreaByIdAndOwner,
    countAreasByOwner,
    insertArea,
    deleteAreaByIdAndOwner,
    countInterventionsInArea
};
