const { MongoClient } = require('mongodb');
const env = require('./env');

let client = null;
let db = null;

// Si collega a MongoDB. Se non ci riesce lancia un errore: il server non deve
// partire senza database, altrimenti i dati andrebbero persi senza che nessuno se ne accorga.
async function connectToMongoDB() {
    if (!env.MONGODB_URI) {
        throw new Error('MONGODB_URI mancante: controlla il file .env del service');
    }

    client = new MongoClient(env.MONGODB_URI);
    await client.connect();
    db = client.db(env.MONGODB_DB_NAME);

    // Indici: id univoco per bene e ricerca veloce per proprietario
    await db.collection('assets').createIndex({ id: 1 }, { unique: true });
    await db.collection('assets').createIndex({ ownerId: 1 });

    console.log(`Connesso a MongoDB (database: ${env.MONGODB_DB_NAME})`);
    return db;
}

// Restituisce il database già connesso
function getDb() {
    if (!db) throw new Error('Database non connesso');
    return db;
}

async function disconnectFromMongoDB() {
    if (client) await client.close();
    client = null;
    db = null;
}

module.exports = { connectToMongoDB, disconnectFromMongoDB, getDb };