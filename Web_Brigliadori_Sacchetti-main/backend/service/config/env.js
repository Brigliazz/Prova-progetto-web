require("dotenv").config();

module.exports = {
    // Chiave condivisa con il gateway (deve essere identica a quella del gateway)
    INTERNAL_KEY: process.env.INTERNAL_KEY || "dev-internal-key-change-me",

    PORT: parseInt(process.env.PORT || "3000", 10),

    // Database MongoDB (Atlas)
    MONGODB_URI: process.env.MONGODB_URI || "",
    MONGODB_DB_NAME: process.env.MONGODB_DB_NAME || "homelog",

    // Notifiche email (scheduler scadenze). Se mancano, l'invio resta disattivato.
    SMTP_HOST: process.env.SMTP_HOST || "smtp.ethereal.email",
    SMTP_PORT: parseInt(process.env.SMTP_PORT || "587", 10),
    SMTP_USER: process.env.SMTP_USER || "",
    SMTP_PASS: process.env.SMTP_PASS || "",
    NOTIFY_EMAIL: process.env.NOTIFY_EMAIL || "",

    // Cloudinary (storage scontrini su cloud)
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || ""
};