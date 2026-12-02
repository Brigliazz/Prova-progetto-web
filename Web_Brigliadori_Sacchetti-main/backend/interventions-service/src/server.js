const express = require('express');

const env = require('../config/env');
const { connectToMongoDB } = require('../config/db');
const { logError } = require('./utils/logger');
const requireGateway = require('./middleware/requireGateway');

const app = express();

app.use(express.json());

// Solo API: la pagina HTML e i suoi file statici li serve il service principale.
// Le richieste passano solo dal gateway, con utente autenticato.
app.use('/interventions', requireGateway, require('./routes/interventions'));

// Errori imprevisti (per esempio il database che non risponde): risposta 500 pulita
app.use((err, req, res, next) => {
    logError('Errore:', err);
    res.status(500).json({ error: 'Errore del server' });
});

// Se il database non risponde il server resta attivo (le API rispondono 500) e riprova ogni 30 secondi,
// invece di terminare il processo: su Vercel un process.exit farebbe fallire la funzione all'avvio.
function connectWithRetry() {
    connectToMongoDB().catch((err) => {
        logError('Impossibile collegarsi a MongoDB, nuovo tentativo tra 30 secondi:', err.message);
        setTimeout(connectWithRetry, 30000).unref();
    });
}

connectWithRetry();

app.listen(env.PORT, () => {
    console.log(`Interventions service avviato su http://localhost:${env.PORT}`);
});
