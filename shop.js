// Eventi Umami che data-umami-event non copre.
// I clic su link e pulsanti sono dichiarati nell'HTML.
(() => {
    const track = (name, data) => { if (window.umami) umami.track(name, data) };
    const pagina = document.body.dataset.pagina;
    const fermo = matchMedia('(prefers-reduced-motion: reduce)');

    // La scheda si gira anche in uscita solo dove display si può animare (non in Firefox).
    const prova = document.body.appendChild(document.createElement('i'));
    prova.style.transition = 'display 1s allow-discrete';
    getComputedStyle(prova).display;
    prova.style.display = 'none';
    const scheda_esce = getComputedStyle(prova).display !== 'none';
    prova.remove();

    // Home: chiusura di una scheda (pulsante ×, Esc o clic fuori).
    // Il nome deriva dall'evento del francobollo: "Apri scheda X" → "Chiudi scheda X".
    document.querySelectorAll('[popover]').forEach(scheda => {
        const francobollo = document.querySelector(`[popovertarget="${scheda.id}"][data-umami-event]`);
        if (!francobollo) return;
        const nome = francobollo.dataset.umamiEvent.replace(/^Apri/, 'Chiudi');

        // Apertura: il francobollo si stacca, vola al centro e si gira di taglio.
        // La scheda continua la rotazione (post.css). Alla chiusura il percorso è inverso.
        // Il volo è una sola animazione di transform, con fotogrammi già calcolati e senza
        // ritardi: così la esegue il compositor e resta fluida anche su telefoni lenti.
        let volo;
        const stile = getComputedStyle(francobollo);
        const dolce = t => t * t * (3 - 2 * t);
        const misto = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
        const muovi = apre => {
            if (fermo.matches || !francobollo.animate || !(apre || volo)) return;
            // Cambio di idea a metà volo: il francobollo torna indietro dal punto in cui si trova.
            if (volo && volo.playState === 'running') return volo.reverse();
            if (volo) volo.cancel();
            // Posa a riposo: [x, y, rotazione Y in gradi, rotazione Z in radianti, scala].
            const m = new DOMMatrix(stile.transform);
            const riposo = [m.e, m.f, 0, Math.atan2(m.b, m.a), Math.hypot(m.a, m.b)];
            // Distanza dal centro dello schermo, dove si apre la scheda.
            const r = francobollo.getBoundingClientRect();
            const x = document.documentElement.clientWidth / 2 - (r.left + r.width / 2 - m.e);
            const y = innerHeight / 2 - (r.top + r.height / 2 - m.f);
            const verso = x < 0 ? -1 : 1;
            const scala = Math.min(.9 * Math.min(510, .94 * innerWidth) / francobollo.offsetWidth, .4 * innerHeight / francobollo.offsetHeight);
            const staccato = [0, -14, 0, 0, 1.12];
            const di_taglio = [0, 0, 90 * verso, 0, scala];
            // translateZ porta il francobollo davanti agli altri: Safari ordina in profondità
            // i livelli 3D, e la metà che ruota all'indietro finirebbe dietro ai vicini.
            // Tre pose (a → b → c) con il cambio a `quando`; `viaggio` dice quanta strada è fatta.
            // `attesa` tiene ferma la prima posa, in millisecondi, prima dei `durata` del volo.
            const tratta = (a, b, c, quando, e1, e2, viaggio, attesa, durata, fill) => {
                const inizio = attesa / (attesa + durata);
                const pose = Array.from({ length: 17 }, (_, i) => {
                    const t = i / 16;
                    const p = t < quando ? misto(a, b, e1(t / quando)) : misto(b, c, e2((t - quando) / (1 - quando)));
                    return { offset: inizio + (1 - inizio) * t, transform: `translate(${p[0] + x * viaggio(t)}px,${p[1] + y * viaggio(t)}px) translateZ(400px) perspective(900px) rotateY(${p[2]}deg) rotate(${p[3]}rad) scale(${p[4]})` };
                });
                if (inizio) pose.unshift({ ...pose[0], offset: 0 });
                return francobollo.animate(pose, { duration: attesa + durata, fill });
            };
            // Una transizione di :hover in corso toglierebbe il volo dal compositor: resta spenta fino al ritorno.
            francobollo.style.transition = 'none';
            francobollo.style.zIndex = 3;
            scheda.style.setProperty('--d', verso);
            // Al ritorno il francobollo aspetta di taglio che la scheda si sia girata.
            volo = apre
                ? tratta(riposo, staccato, di_taglio, .3, t => 1 - (1 - t) ** 2, t => t ** 2.5, dolce, 0, 380, 'forwards')
                : tratta(di_taglio, staccato, riposo, .7, t => 1 - (1 - t) ** 3, dolce, t => 1 - dolce(t), scheda_esce ? 180 : 0, 460, 'backwards');
            volo.onfinish = () => { if (!scheda.matches(':popover-open')) francobollo.style.zIndex = francobollo.style.transition = '' };
        };
        scheda.addEventListener('beforetoggle', e => muovi(e.newState === 'open'));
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
