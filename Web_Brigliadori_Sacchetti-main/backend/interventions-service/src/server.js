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

// Prima ci si collega al database, poi si accettano richieste
async function startServer() {
    try {
        await connectToMongoDB();
    } catch (err) {
        logError('Impossibile collegarsi a MongoDB:', err.message);
        process.exit(1);
    }

    app.listen(env.PORT, () => {
        console.log(`Interventions service avviato su http://localhost:${env.PORT}`);
    });
}

startServer();
