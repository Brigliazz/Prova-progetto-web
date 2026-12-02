const { MongoClient } = require('mongodb');
const env = require('./env');

let client = null;
let db = null;

// Si collega a MongoDB. Se non ci riesce lancia un errore (il server non parte senza database).
async function connectToMongoDB() {
    if (!env.MONGODB_URI) {
        throw new Error('MONGODB_URI mancante: controlla il file .env dell\'auth-service');
    }

    client = new MongoClient(env.MONGODB_URI);
    await client.connect();
    db = client.db(env.MONGODB_DB_NAME);

    // Un solo utente per ogni account Google
    await db.collection('users').createIndex({ googleId: 1 }, { unique: true });

    console.log(`Connesso a MongoDB (database: ${env.MONGODB_DB_NAME})`);
    return db;
}

async function disconnectFromMongoDB() {
    if (client) await client.close();
    client = null;
    db = null;
}

// Salva o aggiorna l'utente che fa login con Google (collezione "users")
async function saveGoogleUser(profile) {
    if (!db) throw new Error('Database non connesso');
    const users = db.collection('users');

    const filter = { googleId: profile.id };
    const update = {
        $set: {
            googleId: profile.id,
            displayName: profile.displayName || '',
            firstName: profile.name?.givenName || profile.displayName?.split(' ')[0] || 'utente',
            email: profile.emails?.[0]?.value || '',
            avatar: profile.photos?.[0]?.value || '',
            provider: 'google',
            lastLogin: new Date()
        },
        // createdAt viene scritto solo la prima volta
        $setOnInsert: { createdAt: new Date() }
    };

    await users.updateOne(filter, update, { upsert: true });
    return users.findOne(filter);
}

module.exports = { connectToMongoDB, disconnectFromMongoDB, saveGoogleUser };