// Eventi Umami che data-umami-event non copre.
// I clic su link e pulsanti sono dichiarati nell'HTML.
(() => {
    const track = (name, data) => { if (window.umami) umami.track(name, data) };
    const pagina = document.body.dataset.pagina;

    // Home: chiusura di una scheda (pulsante ×, Esc o clic fuori).
    // Il nome deriva dall'evento del francobollo: "Apri scheda X" → "Chiudi scheda X".
    document.querySelectorAll('[popover]').forEach(scheda => {
        const francobollo = document.querySelector(`[popovertarget="${scheda.id}"][data-umami-event]`);
        if (!francobollo) return;
        const nome = francobollo.dataset.umamiEvent.replace(/^Apri/, 'Chiudi');
        scheda.addEventListener('toggle', e => { if (e.newState === 'closed') track(nome) });
    });

    // Pagina 404: quale indirizzo non esiste.
    if (pagina === '404') track('Pagina non trovata', { percorso: location.pathname });

    // Pagina grazie: BTCPay rimanda qui dopo il pagamento, con ?p=<prodotto>.
    // Si conta una volta per sessione: ricaricare la pagina non aggiunge acquisti.
    if (pagina === 'grazie') {
        const prodotti = { 'guida-privacy': 'Guida Privacy', 'guida-bitcoin': 'Guida Bitcoin', bundle: 'Bundle', sim: 'SIM' };
        const p = new URLSearchParams(location.search).get('p');
        const nome = 'Acquisto completato: ' + (prodotti[p] || 'prodotto non indicato');
        let contato = false;
        try { contato = sessionStorage.getItem(nome); sessionStorage.setItem(nome, '1') } catch {}
        if (!contato) track(nome);
    }
})();
