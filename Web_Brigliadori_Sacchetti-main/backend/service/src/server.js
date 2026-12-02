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

// Prima ci si collega al database, poi si accettano richieste
async function startServer() {
    try {
        await connectToMongoDB();
    } catch (err) {
        logError('Impossibile collegarsi a MongoDB:', err.message);
        process.exit(1);
    }

    initScheduler();

    app.listen(env.PORT, () => {
        console.log(`Server avviato su http://localhost:${env.PORT}`);
    });
}

startServer();