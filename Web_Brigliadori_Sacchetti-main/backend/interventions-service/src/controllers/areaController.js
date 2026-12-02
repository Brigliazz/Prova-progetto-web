const {
    findAreasByOwner,
    findAreaByKey,
    findAreaByIdAndOwner,
    countAreasByOwner,
    insertArea,
    deleteAreaByIdAndOwner,
    countInterventionsInArea
} = require('../utils/storage');
const { newId } = require('../utils/ids');
const { DEFAULT_AREAS, MAX_AREA_NAME, MAX_CUSTOM_AREAS } = require('../utils/constants');

// Ambiti dell'utente: quelli fissi (Casa, Giardino, Auto) + quelli che ha creato lui.

exports.getAll = async (req, res) => {
    const custom = await findAreasByOwner(req.userId);
    res.json({
        defaults: DEFAULT_AREAS,
        custom: custom.map(a => ({ id: a.id, name: a.name }))
    });
};

exports.create = async (req, res) => {
    // spazi multipli ridotti a uno, così "Casa  mare" e "Casa mare" sono lo stesso ambito
    const name = String((req.body && req.body.name) || '').trim().replace(/\s+/g, ' ');
    if (!name) return res.status(400).json({ error: 'Il nome dell\'ambito è obbligatorio' });
    if (name.length > MAX_AREA_NAME) {
        return res.status(400).json({ error: `Il nome può avere al massimo ${MAX_AREA_NAME} caratteri` });
    }

    const key = name.toLowerCase();
    const duplicate = DEFAULT_AREAS.some(a => a.toLowerCase() === key)
        || await findAreaByKey(req.userId, key);
    if (duplicate) return res.status(409).json({ error: 'Esiste già un ambito con questo nome' });

    if (await countAreasByOwner(req.userId) >= MAX_CUSTOM_AREAS) {
        return res.status(400).json({ error: `Puoi creare al massimo ${MAX_CUSTOM_AREAS} ambiti personalizzati` });
    }

    const area = { id: newId(), ownerId: req.userId, name, key, createdAt: new Date().toISOString() };
    try {
        await insertArea(area);
    } catch (err) {
        // due richieste ravvicinate con lo stesso nome: l'indice univoco blocca la seconda
        if (err && err.code === 11000) {
            return res.status(409).json({ error: 'Esiste già un ambito con questo nome' });
        }
        throw err;
    }
    res.status(201).json({ id: area.id, name: area.name });
};

exports.remove = async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID non valido' });

    const area = await findAreaByIdAndOwner(id, req.userId);
    if (!area) return res.status(404).json({ error: 'Ambito non trovato' });

    const inUse = await countInterventionsInArea(req.userId, area.name);
    if (inUse > 0) {
        return res.status(409).json({
            error: `Ambito usato da ${inUse} interventi: spostali in un altro ambito o eliminali prima`
        });
    }

    await deleteAreaByIdAndOwner(id, req.userId);
    res.json({ success: true, message: 'Ambito rimosso' });
};
