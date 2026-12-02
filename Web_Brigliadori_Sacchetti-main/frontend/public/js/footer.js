// Carica il footer condiviso
async function loadFooter() {
    const container = document.getElementById('footer-placeholder');
    if (!container) return;

    try {
        const res = await fetch('/api/v1/components/footer.html');
        if (res.ok) container.innerHTML = await res.text();
    } catch (_) {}
}

document.addEventListener('DOMContentLoaded', loadFooter);