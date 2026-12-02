require("dotenv").config();

// Su Vercel questi URL vengono iniettati dai "service bindings" definiti in vercel.json
// (SERVICE_URL, AUTH_SERVICE_URL, INTERVENTIONS_SERVICE_URL): non vanno impostati a mano.
// In locale (Run.bat) restano validi i default su localhost.
// Lo slash finale viene tolto perché il codice compone gli URL come `${base}/percorso`.
const baseUrl = (value, fallback) => (value || fallback).replace(/\/+$/, "");

module.exports = {
    SERVICE_URL: baseUrl(process.env.SERVICE_URL, "http://localhost:3000"),
    // PORT viene impostata da `vercel dev`; in locale con Run.bat resta 4000
    GATEWAY_PORT: parseInt(process.env.PORT || process.env.GATEWAY_PORT || "4000", 10),
    AUTH_SERVICE_URL: baseUrl(process.env.AUTH_SERVICE_URL, "http://localhost:3001"),
    INTERVENTIONS_SERVICE_URL: baseUrl(process.env.INTERVENTIONS_SERVICE_URL, "http://localhost:3002"),
    // Chiave condivisa con il service: prova che la richiesta arriva dal gateway
    INTERNAL_KEY: process.env.INTERNAL_KEY || "dev-internal-key-change-me",
};
//in questo caso il file serve solo per gestire comodamente il numero di porta del gateway, fuori dal codice del server
//qui env non è necessario, si puo mettere come non farlo
