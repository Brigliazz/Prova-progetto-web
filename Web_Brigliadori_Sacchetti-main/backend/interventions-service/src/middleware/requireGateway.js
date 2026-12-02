const env = require('../../config/env');

// Accetta solo richieste arrivate dal gateway (che ha già controllato il login).
// Chi chiama direttamente la porta 3002 senza la chiave viene rifiutato.
module.exports = (req, res, next) => {
    const key = req.headers['x-internal-key'];
    const userId = req.headers['x-user-id'];

    if (key !== env.INTERNAL_KEY || !userId) {
        return res.status(401).json({ error: 'Non autorizzato' });
    }

    req.userId = String(userId);
    next();
};
