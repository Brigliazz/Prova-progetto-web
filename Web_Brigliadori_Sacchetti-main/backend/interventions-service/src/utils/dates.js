// Helper per le date in formato YYYY-MM-DD (orario locale, come nel service dei beni)
const toYMD = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const todayYMD = () => toYMD(new Date());

// true solo se la stringa è una data che esiste davvero (rifiuta per esempio 2026-02-31)
const isRealYMD = (ymd) => {
    const [y, m, d] = ymd.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
};

module.exports = { toYMD, todayYMD, isRealYMD };
