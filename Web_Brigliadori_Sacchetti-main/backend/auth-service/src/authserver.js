require("dotenv").config();

const express = require("express");
const session = require("express-session");
const passport = require("../config/passport");
const env = require("../config/env");
const { connectToMongoDB } = require("../config/db");
const googleAuthRoutes = require("./routes/authRoutes");

const app = express();

// Siamo dietro al gateway (reverse proxy): serve per i cookie "secure" in produzione
app.set("trust proxy", 1);

app.use(
  session({
    secret: env.SESSION_SECRET, // letto dal .env, non più scritto nel codice
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // il JS del browser non può leggere il cookie
      sameSite: "lax", // necessario per il ritorno da Google
      secure: env.NODE_ENV === "production", // solo HTTPS in produzione
      maxAge: 1000 * 60 * 60 * 8, // 8 ore
    },
    // Senza "store" usa MemoryStore: ok per sviluppo, si svuota a ogni riavvio
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use("/", googleAuthRoutes);

// Se il database non risponde il server resta attivo (il login fallisce) e riprova ogni 30 secondi,
// invece di terminare il processo: su Vercel un process.exit farebbe fallire la funzione all'avvio.
function connectWithRetry() {
  connectToMongoDB().catch((err) => {
    console.error("Impossibile collegarsi a MongoDB, nuovo tentativo tra 30 secondi:", err.message);
    setTimeout(connectWithRetry, 30000).unref();
  });
}

connectWithRetry();

app.listen(env.AUTH_PORT, () => {
  console.log(`Auth Server avviato su http://localhost:${env.AUTH_PORT}`);
});
