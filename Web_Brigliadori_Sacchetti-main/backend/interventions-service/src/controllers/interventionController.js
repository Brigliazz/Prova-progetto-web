const {
    findByOwner,
    findByIdAndOwner,
    insertIntervention,
    updateByIdAndOwner,
    deleteByIdAndOwner,
    findOwnedAssets,
    findAreaByKey
} = require('../utils/storage');
const { newId } = require('../utils/ids');
const { DEFAULT_AREAS } = require('../utils/constants');
const { validateIntervention } = require('../utils/validateIntervention');

// Ogni funzione lavora solo sugli interventi dell'utente loggato (req.userId, messo dal gateway).
// Gli errori del database vengono gestiti dal gestore errori in server.js (risposta 500).

// Controlla i dati e verifica quello che dipende dal database: l'ambito deve essere uno fisso
// o uno creato dall'utente, il bene collegato deve essere suo (e se ne copia il nome, così
// il registro resta leggibile anche se il bene viene eliminato in seguito).
// Restituisce { data } oppure { error }.
const round2 = (n) => Math.round(n * 100) / 100; // arrotonda ai centesimi

async function prepare(ownerId, body) {
    const { error, value } = validateIntervention(body);
    if (error) return { error };

    const wanted = value.area.toLowerCase();
    let area = DEFAULT_AREAS.find(a => a.toLowerCase() === wanted);
    if (!area) {
        const custom = await findAreaByKey(ownerId, wanted);
        area = custom ? custom.name : null;
    }
    if (!area) return { error: 'Ambito non valido' };

    // Beni collegati: tutti devono essere dell'utente. Si copiano nome e prezzo del momento,
    // così il registro resta leggibile e coerente anche se il bene cambia o viene eliminato.
    let assets = [];
    if (value.assetIds.length > 0) {
        const found = await findOwnedAssets(ownerId, value.assetIds);
        const byId = new Map(found.map(a => [a.id, a]));
        if (value.assetIds.some(id => !byId.has(id))) return { error: 'Bene collegato non trovato' };
        assets = value.assetIds.map(id => {
            const a = byId.get(id);
            return { id: a.id, name: a.name, price: typeof a.price === 'number' ? a.price : null };
        });
    }

    // Totale = prezzo dei beni (quelli senza prezzo contano 0) + costo dell'intervento
    const assetsTotal = round2(assets.reduce((sum, a) => sum + (a.price || 0), 0));
    const total = round2(assetsTotal + value.cost);

    return { data: { ...value, area, assets, assetsTotal, total } };
}

const parseId = (raw) => {
    const id = Number(raw);
    return Number.isInteger(id) ? id : null;
};

exports.getAll = async (req, res) => {
    const extra = {};
    if (req.query.assetId !== undefined) {
        const assetId = parseId(req.query.assetId);
        if (assetId === null) return res.status(400).json({ error: 'Bene non valido' });
        // nuovo formato (assetIds) e vecchio (assetId singolo)
        extra.$or = [{ assetIds: assetId }, { assetId }];
    }
    if (req.query.area !== undefined) extra.area = String(req.query.area);
    res.json(await findByOwner(req.userId, extra));
};

exports.create = async (req, res) => {
    const { error, data } = await prepare(req.userId, req.body);
    if (error) return res.status(400).json({ error });

    const newItem = {
        id: newId(),
        ownerId: req.userId,
        ...data,
        createdAt: new Date().toISOString()
    };

    await insertIntervention(newItem);
    res.status(201).json(newItem);
};

exports.update = async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'ID non valido' });

    const { error, data } = await prepare(req.userId, req.body);
    if (error) return res.status(400).json({ error });

    const updated = await updateByIdAndOwner(id, req.userId, {
        ...data,
        updatedAt: new Date().toISOString()
    });
    if (!updated) return res.status(404).json({ error: 'Intervento non trovato' });

    res.json(updated);
};

exports.remove = async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'ID non valido' });

    const item = await findByIdAndOwner(id, req.userId);
    if (!item) return res.status(404).json({ error: 'Intervento non trovato' });

    await deleteByIdAndOwner(id, req.userId);
    res.json({ success: true, message: 'Intervento rimosso' });
};
