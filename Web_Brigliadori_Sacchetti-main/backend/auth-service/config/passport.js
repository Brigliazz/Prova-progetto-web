const passport = require("passport");
// lo scopo della libreria è gestire l'autenticazione e mantenere l'identità dell'utente.
// Permette di autenticarsi tramite account Google.
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const { saveGoogleUser } = require("./db");

// Registrazione della strategia Google in Passport
passport.use(
  //definisce la strategia, ossia quando l'utente si autentica
  new GoogleStrategy(
    {
      //dati ottenuti dal file .env
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      // Su Vercel: https://<dominio>/api/v1/auth/google/callback (passa dal gateway)
      callbackURL: process.env.GOOGLE_CALLBACK_URL || "http://localhost:3001/google/callback",
    },
    // Google restituisce i dati dell'utente autenticato.
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Salva (o aggiorna) l'utente su MongoDB e lo restituisce a Passport
        const user = await saveGoogleUser(profile);
        return done(null, user);
      } catch (err) {
        // Se il database non risponde il login fallisce, invece di far entrare un utente non salvato
        console.error("Errore salvataggio utente su MongoDB:", err.message);
        return done(err);
      }
    }
  )
);

// In sessione teniamo solo i dati che servono (non l'intero documento di MongoDB)
passport.serializeUser((user, done) => {
  done(null, {
    googleId: user.googleId,
    displayName: user.displayName,
    firstName: user.firstName,
    email: user.email,
  });
});

passport.deserializeUser((user, done) => {
  done(null, user);
});

module.exports = passport;
