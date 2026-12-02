const express = require('express');
const cors = require('cors');

const env = require('../config/env');
const paths = require('../config/path');
const { connectToMongoDB } = require('../config/db');
const { initScheduler } = require('./utils/notifier');
const { logError } = require('./utils/logger');
const requireGateway = require('./middleware/requireGateway');

const app = express();

app.use(cors());
app.use(express.json());

app.use(express.static(paths.PUBLIC_PATH, {
    setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache')
}));

app.use('/', require('./routes/pageRoutes'));

// API e scontrini: solo tramite gateway, con utente autenticato
app.use('/assets', requireGateway, require('./routes/assets'));
app.use('/ocr', requireGateway, require('./routes/ocr'));
app.use('/uploads', requireGateway, require('./routes/uploads'));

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
initScheduler();

app.listen(env.PORT, () => {
    console.log(`Server avviato su http://localhost:${env.PORT}`);
});
