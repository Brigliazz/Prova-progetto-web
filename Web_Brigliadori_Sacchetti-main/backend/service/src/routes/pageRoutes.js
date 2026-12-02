// Raccoglie qui tutte le rotte GET delle pagine (percorsi che l'utente apre nel browser)
const express = require("express");
const path = require("path");
const router = express.Router();
const paths = require("../../config/path");

// HOME (dashboard)
router.get("/", (req, res) => {
    res.sendFile(path.join(paths.PUBLIC_PATH, "index.html"));
});

// LOGIN
router.get("/login", (req, res) => {
    res.sendFile(path.join(paths.PUBLIC_PATH, "Login.html"));
});

module.exports = router;
