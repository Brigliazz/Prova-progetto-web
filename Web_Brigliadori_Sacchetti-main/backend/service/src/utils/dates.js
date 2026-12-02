// Helper condivisi per le date (confronto su stringhe YYYY-MM-DD in orario locale,
// così "scade oggi" viene considerato correttamente in scadenza e non già scaduto).
const toYMD = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const todayYMD = () => toYMD(new Date());

const addDaysYMD = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return toYMD(d);
};

// true se la scadenza è tra oggi e i prossimi `days` giorni (inclusi)
const isExpiringSoon = (expYMD, days = 30) => {
    return expYMD >= todayYMD() && expYMD <= addDaysYMD(days);
};

// Aggiunge mesi senza "sforare" (es. 31 gen + 1 mese = 28/29 feb, non 3 marzo)
const addMonthsYMD = (ymd, months) => {
    const [y, m, d] = ymd.split('-').map(Number);
    const target = new Date(y, m - 1 + months, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(d, lastDay));
    return toYMD(target);
};

module.exports = { toYMD, todayYMD, addDaysYMD, isExpiringSoon, addMonthsYMD };