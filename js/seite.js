// innskin – kleine Helfer für die Seite: Preis-Reiter, Kopfzeile, Rundgang.

document.addEventListener('DOMContentLoaded', () => {

  // Dauer („· 50 min“) in ein eigenes Kästchen, damit die Preislisten-Vorschläge sie anders setzen können
  document.querySelectorAll('.preisliste li > span:first-child').forEach((name) => {
    if (name.children.length) return;
    const m = name.textContent.match(/^(.*?)\s·\s(\d+\s*min)$/);
    if (!m) return;
    name.textContent = m[1];
    const dauer = document.createElement('span');
    dauer.className = 'dauer';
    dauer.textContent = m[2];
    name.append(dauer);
  });

  // Preis-Reiter umschalten
  const reiter = [...document.querySelectorAll('.reiter [role="tab"]')];
  function zeige(name) {
    document.querySelectorAll('.preisbild [data-fuer]').forEach((bild) => bild.classList.toggle('aktiv', bild.dataset.fuer === name));
    reiter.forEach((knopf) => {
      const aktiv = knopf.id === 'r-' + name;
      knopf.setAttribute('aria-selected', aktiv);
      knopf.tabIndex = aktiv ? 0 : -1;
      document.getElementById(knopf.getAttribute('aria-controls')).hidden = !aktiv;
    });
  }
  reiter.forEach((knopf, i) => {
    knopf.addEventListener('click', () => {
      zeige(knopf.id.slice(2));
      // wer weit unten in einer langen Liste umschaltet, landet am Anfang der neuen Kategorie
      const streifen = document.querySelector('.preisbild');
      if (streifen && streifen.getBoundingClientRect().top < 0) streifen.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    knopf.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const naechster = reiter[(i + (e.key === 'ArrowRight' ? 1 : reiter.length - 1)) % reiter.length];
      naechster.focus();
      zeige(naechster.id.slice(2));
    });
  });

  // Links wie „Hydrafacial-Preise“ öffnen gleich den passenden Reiter
  document.querySelectorAll('[data-reiter]').forEach((link) => {
    link.addEventListener('click', () => zeige(link.dataset.reiter));
  });

  // Menüleiste erst zeigen, wenn die Meta-Zeile oben weggescrollt ist
  const meta = document.querySelector('.hero-meta');
  const kopfLeiste = document.querySelector('.kopf');
  if (meta && kopfLeiste && 'IntersectionObserver' in window) {
    new IntersectionObserver(([eintrag]) => {
      kopfLeiste.classList.toggle('sichtbar', !eintrag.isIntersecting && eintrag.boundingClientRect.top < 0);
    }).observe(meta);
  } else if (kopfLeiste) {
    kopfLeiste.classList.add('sichtbar');
  }

  // Kleines Logo in der Kopfzeile erst zeigen, wenn das große weggescrollt ist
  const kopf = document.querySelector('.kopf');
  const grossesLogo = document.querySelector('.hero-logo');
  if (kopf && grossesLogo && 'IntersectionObserver' in window) {
    new IntersectionObserver(([eintrag]) => {
      kopf.classList.toggle('gescrollt', !eintrag.isIntersecting);
    }, { rootMargin: '-64px 0px 0px 0px' }).observe(grossesLogo);
  }

  // Handy-Menü auf- und zuklappen
  const menueKnopf = document.querySelector('.menue-knopf');
  if (menueKnopf && kopfLeiste) {
    const schliessen = () => { kopfLeiste.classList.remove('offen'); menueKnopf.setAttribute('aria-expanded', 'false'); };
    menueKnopf.addEventListener('click', () => {
      const offen = kopfLeiste.classList.toggle('offen');
      menueKnopf.setAttribute('aria-expanded', String(offen));
    });
    document.querySelectorAll('#hauptmenue a').forEach((a) => a.addEventListener('click', schliessen));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') schliessen(); });
  }

  // Vorlauf im Kopfbereich: beim Laden blitzen die anderen Personen kurz hintereinander auf
  // (harte Schnitte, in der Reihenfolge der Seite; data-dauer = länger sichtbar), dann kommt die
  // erste Frau weich herein und bleibt. Bei „Bewegung reduzieren“ steht sie gleich da.
  const buehne = document.querySelector('.hero-personen');
  const personen = [...document.querySelectorAll('.hero-personen .person')];
  const vorlauf = document.documentElement.classList.contains('vorlauf');
  if (buehne && personen.length > 1 && vorlauf) {
    // Jede Person wird nur einmal geladen, auch wenn sie mehrfach angefragt wird (langsames Netz)
    const geladen = new Map();
    const laden = (person) => {
      if (!geladen.has(person)) geladen.set(person, new Promise((fertig) => {
        const bilder = [...person.querySelectorAll('image[data-href]')];
        let offen = bilder.length;
        if (!offen) return fertig();
        bilder.forEach((bild) => {
          const ziel = bild.dataset.href;
          const vorab = new Image();
          vorab.onload = vorab.onerror = () => {
            bild.setAttribute('href', ziel);
            bild.removeAttribute('data-href');
            if (--offen === 0) fertig();
          };
          vorab.src = ziel;
        });
      }));
      return geladen.get(person);
    };
    const warte = (ms) => new Promise((weiter) => setTimeout(weiter, ms));
    const andere = personen.slice(1);
    const alleDa = Promise.all([laden(personen[0]), ...andere.map(laden)]);
    let durchlauf = 0;
    const abspielen = async () => {
      const nr = ++durchlauf;
      buehne.classList.remove('fertig');
      andere.forEach((p) => p.classList.remove('blitz'));
      // höchstens 4 s auf die Bilder warten, sonst gleich zur Frau
      const geschafft = await Promise.race([alleDa.then(() => true), warte(4000).then(() => false)]);
      if (geschafft) {
        await warte(300);
        for (const p of andere) {
          if (nr !== durchlauf) return;
          andere.forEach((q) => q.classList.toggle('blitz', q === p));
          await warte(Number(p.dataset.dauer) || 250);
        }
      }
      if (nr !== durchlauf) return;
      andere.forEach((p) => p.classList.remove('blitz'));
      buehne.classList.add('fertig');
    };
    abspielen();
    window.heroVorlauf = abspielen;   // für den Knopf „Animation“ in der Design-Auswahl
  }

  // Ruhige Einblendung beim Scrollen: [data-einblenden] kommt sanft herein, sobald es ins Bild rückt.
  // Ohne Bewegung (oder in alten Browsern) ist alles sofort sichtbar.
  const bewegung = document.documentElement.classList.contains('bewegung');
  const einblendbar = () => [...document.querySelectorAll('[data-einblenden]')];
  let beobachter = null;
  if (bewegung && 'IntersectionObserver' in window) {
    beobachter = new IntersectionObserver((eintraege) => {
      eintraege.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('sichtbar');
        beobachter.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    einblendbar().forEach((el) => {
      // was beim Laden schon (auch nur teilweise) im Bild ist, gleich einblenden – nicht erst beim Scrollen
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('sichtbar');
      else beobachter.observe(el);
    });
  } else {
    einblendbar().forEach((el) => el.classList.add('sichtbar'));
  }

  // „Wort für Wort“: jedes Wort in ein eigenes Kästchen, beim Scrollen werden sie nacheinander dunkel
  const woerterSaetze = [...document.querySelectorAll('[data-woerter]')].map((satz) => {
    const knoten = [];
    const gang = document.createTreeWalker(satz, NodeFilter.SHOW_TEXT);
    while (gang.nextNode()) knoten.push(gang.currentNode);
    knoten.forEach((k) => {
      const stueck = document.createDocumentFragment();
      k.textContent.split(/(\s+)/).forEach((t) => {
        if (!t) return;
        if (/^\s+$/.test(t)) { stueck.append(t); return; }
        const wort = document.createElement('span');
        wort.className = 'wort';
        wort.textContent = t;
        stueck.append(wort);
      });
      k.replaceWith(stueck);
    });
    return { satz, woerter: [...satz.querySelectorAll('.wort')] };
  });
  let woerterMalen = () => {};
  if (bewegung && woerterSaetze.length) {
    let geplant = false;
    woerterMalen = () => {
      geplant = false;
      const hoehe = window.innerHeight;
      woerterSaetze.forEach(({ satz, woerter }) => {
        const r = satz.getBoundingClientRect();
        if (!r.height) return;   // gerade nicht angezeigt
        // 0, wenn der Satz unten ins Bild kommt; 1, wenn er ein Stück nach oben gewandert ist
        const anteil = Math.min(1, Math.max(0, (hoehe * 0.85 - r.top) / (hoehe * 0.5)));
        const an = Math.round(anteil * woerter.length);
        woerter.forEach((w, i) => w.classList.toggle('an', i < an));
      });
    };
    window.addEventListener('scroll', () => { if (!geplant) { geplant = true; requestAnimationFrame(woerterMalen); } }, { passive: true });
    window.addEventListener('resize', woerterMalen);
    woerterMalen();
  }

  // Für die Design-Auswahl: einen Abschnitt nach dem Umschalten nochmal einblenden
  window.bereichNeu = (id) => {
    const bereich = document.getElementById(id);
    if (!bereich) return;
    if (beobachter) {
      bereich.querySelectorAll('[data-einblenden]').forEach((el) => { el.classList.remove('sichtbar'); beobachter.unobserve(el); });
      void bereich.offsetWidth;
      bereich.querySelectorAll('[data-einblenden]').forEach((el) => beobachter.observe(el));
    }
    woerterMalen();
  };

  // Behandlungen als Karussell: rückt alle paar Sekunden um ein Feld weiter (endlos), Pfeile und Wischen
  // zum Navigieren. Hält an, solange man darüber ist oder der Tab im Hintergrund.
  // Bei „Bewegung reduzieren“ läuft es nicht von selbst und springt ohne Gleiten.
  const karussell = document.querySelector('.leistungen');
  const spur = karussell && karussell.querySelector('.leistungen-spur');
  if (spur) {
    const DAUER = 900, TAKT = 3000;
    const gleiten = `transform ${DAUER}ms cubic-bezier(.65, 0, .35, 1)`;
    let beschaeftigt = false;
    const feldBreite = () => spur.firstElementChild.getBoundingClientRect().width;
    const weiter = () => {
      if (beschaeftigt) return;
      beschaeftigt = true;
      const fertig = () => {
        spur.style.transition = 'none';
        spur.appendChild(spur.firstElementChild);   // vorderstes Feld ans Ende hängen
        spur.style.transform = 'none';
        void spur.offsetWidth;
        beschaeftigt = false;
      };
      if (!bewegung) return fertig();
      spur.style.transition = gleiten;
      spur.style.transform = `translateX(${-feldBreite()}px)`;
      setTimeout(fertig, DAUER);
    };
    const zurueck = () => {
      if (beschaeftigt) return;
      beschaeftigt = true;
      spur.style.transition = 'none';
      spur.insertBefore(spur.lastElementChild, spur.firstElementChild);   // hinterstes Feld nach vorn
      if (!bewegung) { spur.style.transform = 'none'; beschaeftigt = false; return; }
      spur.style.transform = `translateX(${-feldBreite()}px)`;
      void spur.offsetWidth;
      spur.style.transition = gleiten;
      spur.style.transform = 'none';
      setTimeout(() => { beschaeftigt = false; }, DAUER);
    };

    // läuft ab dem Laden der Seite (nicht erst, wenn man hinscrollt)
    let uhr = null, darueber = false, tastatur = false;
    const planen = () => {
      clearInterval(uhr); uhr = null;
      if (bewegung && !darueber && !tastatur && !document.hidden) uhr = setInterval(weiter, TAKT);
    };
    planen();
    karussell.addEventListener('mouseenter', () => { darueber = true; planen(); });
    karussell.addEventListener('mouseleave', () => { darueber = false; planen(); });
    // nur bei Bedienung mit der Tastatur anhalten (ein Mausklick lässt den Fokus sonst dauerhaft dort)
    karussell.addEventListener('focusin', (e) => { tastatur = e.target.matches(':focus-visible'); planen(); });
    karussell.addEventListener('focusout', () => { tastatur = false; planen(); });
    document.addEventListener('visibilitychange', planen);
    karussell.querySelector('.karussell-pfeil.weiter').addEventListener('click', () => { weiter(); planen(); });
    karussell.querySelector('.karussell-pfeil.zurueck').addEventListener('click', () => { zurueck(); planen(); });

    // Wischen (Handy und Maus): ein deutlicher Wisch nach links/rechts blättert; danach keinen Klick auslösen
    let startX = null, gewischt = false;
    karussell.addEventListener('pointerdown', (e) => { startX = e.clientX; gewischt = false; });
    karussell.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 45) { gewischt = true; (dx < 0 ? weiter : zurueck)(); planen(); }
    });
    karussell.addEventListener('click', (e) => { if (gewischt) { e.preventDefault(); e.stopPropagation(); gewischt = false; } }, true);
    spur.querySelectorAll('img').forEach((bild) => bild.addEventListener('dragstart', (e) => e.preventDefault()));
  }

  // Virtueller Rundgang: erst auf Klick laden (keine fremden Inhalte ohne Zustimmung)
  const start = document.querySelector('[data-rundgang]');
  if (start) {
    start.addEventListener('click', () => {
      const rahmen = document.createElement('iframe');
      rahmen.src = start.dataset.rundgang;
      rahmen.title = 'Virtueller Rundgang durch das innskin Studio';
      rahmen.allow = 'fullscreen; gyroscope; accelerometer';
      rahmen.allowFullscreen = true;
      document.getElementById('rundgang').appendChild(rahmen);
    });
  }

  const jahr = document.getElementById('jahr');
  if (jahr) jahr.textContent = new Date().getFullYear();

  // ---------- Schnell-Knopf unten rechts (Optik wie der 360°-Rundgang-Knopf) ----------
  // Taucht nach ein paar Sekunden auf und passt sich den Öffnungszeiten an (Wiener Zeit, egal wo man gerade ist):
  //   geöffnet  → „Jetzt geöffnet“ + Telefonnummer zum Anrufen;
  //               am Windows-/Linux-Computer (kann meist nicht telefonieren) nur „Jetzt geöffnet · heute bis 18 Uhr“
  //   geschlossen → „Jetzt Termin online buchen“ (zum Buchungssystem), mit Hinweis, wann das Studio wieder offen ist.
  // Am Desktop zeigt sich die Karte mit dem Text erst beim Darüberfahren, am Handy gibt es nur den runden Knopf.
  // Österreichische Feiertage zählen als geschlossen. Das × schließt ihn für den ganzen Besuch
  // (Merker im Sitzungsspeicher des Browsers, bleibt auf dem Gerät, beim Schließen des Fensters weg).
  // Solange Rundgang oder Fußbereich zu sehen sind, tritt er zur Seite – dort stehen die Angaben ohnehin.
  const OEFFNUNG = { tage: [1, 2, 3, 4, 5], von: 9, bis: 18 };   // Mo–Fr 9–18 Uhr laut Google-Eintrag (plan/seitenplan.md)
  const TEL = '+43 664 99552203', TEL_LINK = 'tel:+4366499552203', BUCHEN = 'https://innskin.belbo.com/';
  const MERKER = 'innskin-schnell-zu', ERSCHEINT_NACH = 8000;
  const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

  const wien = (datum) => {   // Datum und Uhrzeit in Innsbruck
    const t = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Vienna', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(datum)
      .forEach(teil => { if (teil.type !== 'literal') t[teil.type] = +teil.value; });
    return { j: t.year, m: t.month, t: t.day, std: t.hour + t.minute / 60 };
  };
  const feiertage = {};   // gesetzliche Feiertage in Österreich, je Jahr einmal berechnet
  const istFeiertag = (j, m, t) => {
    if (!feiertage[j]) {
      const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
        g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
        l = (32 + 2 * e + 2 * i - h - k) % 7, n = Math.floor((a + 11 * h + 22 * l) / 451),
        ostern = Date.UTC(j, Math.floor((h + l - 7 * n + 114) / 31) - 1, ((h + l - 7 * n + 114) % 31) + 1);
      const beweglich = [1, 39, 50, 60].map(plus => new Date(ostern + plus * 864e5))   // Ostermontag, Christi Himmelfahrt, Pfingstmontag, Fronleichnam
        .map(x => `${x.getUTCMonth() + 1}-${x.getUTCDate()}`);
      feiertage[j] = new Set(['1-1', '1-6', '5-1', '8-15', '10-26', '11-1', '12-8', '12-25', '12-26', ...beweglich]);
    }
    return feiertage[j].has(`${m}-${t}`);
  };
  const arbeitstag = (j, m, t) => OEFFNUNG.tage.includes(new Date(Date.UTC(j, m - 1, t)).getUTCDay()) && !istFeiertag(j, m, t);
  const wannWieder = (w) => {   // „heute ab 9 Uhr“, „morgen ab 9 Uhr“ oder „Montag ab 9 Uhr“
    for (let k = 0; k < 15; k++) {
      const x = new Date(Date.UTC(w.j, w.m - 1, w.t + k));
      if (!arbeitstag(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()) || (k === 0 && w.std >= OEFFNUNG.von)) continue;
      return `${k === 0 ? 'heute' : k === 1 ? 'morgen' : TAGE[x.getUTCDay()]} ab ${OEFFNUNG.von} Uhr`;
    }
    return '';
  };

  const ua = navigator.userAgent;
  const plattform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  const kannAnrufen = !(/win/i.test(plattform) || /Windows/.test(ua) || /CrOS/.test(ua) || (/linux/i.test(plattform) && !/Android/.test(ua)));

  const ring = (text) => `<svg class="schnell-ring" viewBox="0 0 120 120" aria-hidden="true"><path id="schnell-pfad" d="M60,60 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0" fill="none"/><text><textPath href="#schnell-pfad" textLength="292" lengthAdjust="spacing">${text}</textPath></text></svg>`;
  const ZEICHEN = {
    telefon: '<path d="M6.5 3.5h3l1.6 4.2-2.1 1.4a11.5 11.5 0 0 0 5.9 5.9l1.4-2.1 4.2 1.6v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/>',
    kalender: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    uhr: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  };

  const schnell = document.createElement('div');
  schnell.className = 'schnell';
  document.body.appendChild(schnell);
  let bisher = '';
  const zeichne = (jetzt = new Date(), anrufbar = kannAnrufen) => {
    const w = wien(jetzt);
    const offen = arbeitstag(w.j, w.m, w.t) && w.std >= OEFFNUNG.von && w.std < OEFFNUNG.bis;
    const zustand = !offen ? 'zu' : anrufbar ? 'offen' : 'offen-info';
    const wann = offen ? '' : wannWieder(w);
    if (zustand + wann === bisher) return;
    bisher = zustand + wann;
    schnell.dataset.zustand = zustand;
    const karte = (status, haupt) => `<span class="schnell-karte"><span class="schnell-status"><i></i>${status}</span><span class="schnell-haupt">${haupt}</span></span>`;
    const rund = (text, zeichen) => `<span class="schnell-rund">${ring(text)}<svg class="schnell-mitte" viewBox="0 0 24 24" aria-hidden="true">${ZEICHEN[zeichen]}</svg></span>`;
    const zu = '<button class="schnell-zu" type="button" aria-label="Hinweis schließen">×</button>';
    if (zustand === 'offen') {
      schnell.innerHTML = `<a class="schnell-knopf" href="${TEL_LINK}" aria-label="Jetzt geöffnet – anrufen: ${TEL}">`
        + karte('Jetzt geöffnet', TEL) + rund('JETZT GEÖFFNET · RUF UNS AN · ', 'telefon') + '</a>' + zu;
    } else if (zustand === 'offen-info') {
      schnell.innerHTML = '<div class="schnell-knopf">'
        + karte('Jetzt geöffnet', `Heute bis ${OEFFNUNG.bis} Uhr`) + rund(`JETZT GEÖFFNET · BIS ${OEFFNUNG.bis} UHR · `, 'uhr') + '</div>' + zu;
    } else {
      schnell.innerHTML = `<a class="schnell-knopf" href="${BUCHEN}" target="_blank" rel="noopener" aria-label="Jetzt Termin online buchen (neues Fenster)${wann ? ' – Studio wieder offen: ' + wann : ''}">`
        + karte(wann ? `Studio wieder offen: ${wann}` : 'Online-Buchung', 'Jetzt Termin online buchen ↗') + rund('JETZT TERMIN ONLINE BUCHEN · ', 'kalender') + '</a>' + zu;
    }
  };
  zeichne();
  setInterval(() => zeichne(), 60e3);   // springt z. B. um 18 Uhr von selbst auf „geschlossen“
  window.innskinSchnell = zeichne;      // nur zum Ausprobieren: innskinSchnell(new Date('2026-11-30T10:00:00+01:00'), false)

  let weggeklickt = false;
  try { weggeklickt = sessionStorage.getItem(MERKER) === '1'; } catch (fehler) { /* Speicher gesperrt – dann eben nicht merken */ }
  if (!weggeklickt) {
    setTimeout(() => schnell.classList.add('da'), ERSCHEINT_NACH);
  }
  schnell.addEventListener('click', (e) => {
    if (!e.target.closest('.schnell-zu')) return;
    schnell.classList.remove('da');
    try { sessionStorage.setItem(MERKER, '1'); } catch (fehler) { /* siehe oben */ }
  });
  const imWeg = document.querySelectorAll('.rundgang, .fuss');
  if (imWeg.length && 'IntersectionObserver' in window) {
    const sichtbar = new Set();
    const beobachter = new IntersectionObserver((eintraege) => {
      eintraege.forEach(e => (e.isIntersecting ? sichtbar.add(e.target) : sichtbar.delete(e.target)));
      schnell.classList.toggle('weg', sichtbar.size > 0);
    }, { threshold: 0.2 });
    imWeg.forEach(b => beobachter.observe(b));
  }
});
