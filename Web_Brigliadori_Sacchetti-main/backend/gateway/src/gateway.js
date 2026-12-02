const express = require("express");
const config = require("../config/env");

const authProxy = require("../proxies/authProxies");
const serviceProxy = require("../proxies/serviceProxies");
const interventionsProxy = require("../proxies/interventionsproxies");
const { requireAuthApi, requirePage } = require("../middleware/auth");

const app = express();

// Il gateway fa solo da ingresso: inoltra le richieste ai servizi.
// L'utente vede /api/v1/..., i percorsi reali dei servizi restano nascosti.
app.get("/", (req, res) => res.redirect("/api/v1/"));

// Login: pubblico
app.use("/api/v1/auth", authProxy);   // -> auth-service (3001)

// Dashboard: solo per chi ha fatto il login
app.get(["/api/v1", "/api/v1/index.html", "/api/v1/interventi.html"], requirePage);

// API e scontrini: solo per chi ha fatto il login
app.use(["/api/v1/assets", "/api/v1/ocr", "/api/v1/uploads", "/api/v1/interventions"], requireAuthApi);

// Registro interventi: microservizio dedicato (deve stare PRIMA del proxy generico del service)
app.use("/api/v1/interventions", interventionsProxy); // -> interventions-service (3002)

app.use("/api/v1", serviceProxy);     // -> service (3000): API, pagine e file statici

app.listen(config.GATEWAY_PORT, () => {
  console.log(`Gateway attivo su http://localhost:${config.GATEWAY_PORT}`);
});
