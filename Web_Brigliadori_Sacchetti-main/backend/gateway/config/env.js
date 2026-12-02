require("dotenv").config();

module.exports = {
    SERVICE_URL: process.env.SERVICE_URL || "http://localhost:3000",
    GATEWAY_PORT: parseInt(process.env.GATEWAY_PORT || "4000", 10),
    AUTH_SERVICE_URL: process.env.AUTH_SERVICE_URL || "http://localhost:3001",
    INTERVENTIONS_SERVICE_URL: process.env.INTERVENTIONS_SERVICE_URL || "http://localhost:3002",
    // Chiave condivisa con il service: prova che la richiesta arriva dal gateway
    INTERNAL_KEY: process.env.INTERNAL_KEY || "dev-internal-key-change-me",
};
//in questo caso il file serve solo per gestire comodamente il numero di porta del gateway, fuori dal codice del server
//qui env non è necessario, si puo mettere come non farlo