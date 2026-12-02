require("dotenv").config();

module.exports = {
    // Chiave condivisa con il gateway (deve essere identica a quella del gateway e del service)
    INTERNAL_KEY: process.env.INTERNAL_KEY || "dev-internal-key-change-me",

    PORT: parseInt(process.env.INTERVENTIONS_PORT || "3002", 10),

    // Database MongoDB (lo stesso dei beni: database "homelog")
    MONGODB_URI: process.env.MONGODB_URI || "",
    MONGODB_DB_NAME: process.env.MONGODB_DB_NAME || "homelog"
};
