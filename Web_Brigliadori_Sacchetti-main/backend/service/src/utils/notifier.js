const cron = require('node-cron');
const nodemailer = require('nodemailer');
const { findAllAssets } = require('./storage');
const { isExpiringSoon } = require('./dates');
const env = require('../../config/env');
const { ALERT_DAYS } = require('./constants');
const { logInfo, logError } = require('./logger');

// Configurazione trasportatore email (es. Mailtrap, Gmail, SMTP personale)
const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS
    }
});

const escapeHtml = (v) => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const checkAndSendReminders = async () => {
    try {
        const assets = await findAllAssets();
        const expiringSoon = assets.filter(item => isExpiringSoon(item.warrantyExpiration, ALERT_DAYS));

        if (expiringSoon.length === 0) return;

        let emailContent = '<h3>⚠️ Promemoria Scadenza Garanzie HomeLog</h3><ul>';
        expiringSoon.forEach(item => {
            emailContent += `<li><b>${escapeHtml(item.name)}</b> (${escapeHtml(item.brand)}) - Scade il: <b>${item.warrantyExpiration}</b></li>`;
        });
        emailContent += '</ul>';

        logInfo('[NOTIFIER] Invio email di promemoria in corso...');
        // Decommenta e inserisci la tua email reale per ricevere i messaggi
        /*
        await transporter.sendMail({
            from: '"HomeLog Sentinel" <alerts@homelog.local>',
            to: env.NOTIFY_EMAIL,
            subject: "⚠️ Garanzie in Scadenza - HomeLog",
            html: emailContent
        });
        */
        logInfo('[NOTIFIER] Controllo completato. Beni in scadenza trovati:', expiringSoon.length);
    } catch (err) {
        logError('[NOTIFIER] Errore durante il controllo o l\'invio dell\'email:', err);
    }
};

// Pianifica il controllo ogni giorno alle 09:00 del mattino
const initScheduler = () => {
    cron.schedule('0 9 * * *', () => {
        checkAndSendReminders();
    });
};

module.exports = { initScheduler, checkAndSendReminders };