/*
  Det brettede hjørnet øverst til høyre. Under ligger den andre siden som et nytt ark:
  Om meg under forsiden, og arkivet på forsiden under Om meg. Trykker man på hjørnet,
  blas hele siden over, som i en dagbok.

  Vil du justere? Endre tallene her:
*/
const BLAD = {
  hjorne: 185,        // hvor stort det brettede hjørnet er
  hjorneMobil: 95,    // ... på smale skjermer (mobil)
  varighet: 1700,     // hvor lang tid det tar å bla om, i millisekunder
  tykkelse: 3,        // hvor tjukt papiret ser ut, i piksler
};

(function () {
  const TIL = {
    home: { lenke: "om-meg.html", ramme: "om-meg.html", navn: "Om meg", tekst: "img/om-meg-tekst.svg" },
    about: { lenke: "index.html#arkiv", ramme: "index.html", navn: "Mitt arkiv", tekst: "img/mitt-arkiv-tekst.webp" },
  }[document.body.dataset.page];
  if (!TIL) return;
  const MAL = TIL.lenke;
  const iRamme = self !== top;   // siden vises selv som arket under en annen side
  const rolig = matchMedia("(prefers-reduced-motion: reduce)");

  // Arket under, og den ekte siden det blas til, i en ramme
  const bak = document.createElement("div");
  bak.className = "blad-bak";
  bak.setAttribute("aria-hidden", "true");
  bak.innerHTML = `<div class="blad-ark"><span class="blad-tekst"><img src="${TIL.tekst}" alt=""></span></div>`;
  const underark = bak.firstElementChild, tekst = underark.firstElementChild;

  // Bretten og skyggene tegnes her
  const lerret = document.createElement("canvas");
  lerret.className = "blad-brett";
  lerret.setAttribute("aria-hidden", "true");
  const ctx = lerret.getContext("2d");

  // Selve lenken: usynlig, og dekker bare hjørnet
  const lenke = document.createElement("a");
  lenke.className = "blad-lenke";
  lenke.href = MAL;
  lenke.setAttribute("aria-label", TIL.navn);
  document.body.append(bak, lerret, lenke);

  const papir = new Image();
  papir.src = "img/bakgrunn.webp";
  papir.onload = () => { lagBakside(); tegn(); };

  // Baksiden av arket: matt dagbokpapir i samme farge som forsiden. Tegnes én gang og følger så papiret.
  const gammelt = document.createElement("canvas");
  function lagBakside() {
    gammelt.width = Math.max(1, Math.round(B)); gammelt.height = Math.max(1, Math.round(H));
    const g = gammelt.getContext("2d");
    if (papir.naturalWidth) {
      // strukturen i bakgrunnspapiret, uten farge og med tydeligere fibre
      const korn = document.createElement("canvas");
      korn.width = papir.naturalWidth; korn.height = papir.naturalHeight;
      const k = korn.getContext("2d");
      k.drawImage(papir, 0, 0);
      k.globalCompositeOperation = "saturation";
      k.fillStyle = "#808080";
      k.fillRect(0, 0, korn.width, korn.height);
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, B, H);
      g.globalCompositeOperation = "multiply";
      const s = Math.max(B / korn.width, H / korn.height, .75), w = korn.width * s, h = korn.height * s;
      for (let i = 0; i < 3; i++) g.drawImage(korn, (B - w) / 2, (H - h) / 2, w, h);
      // lysne igjen, så bare fibrene står tydeligere frem
      g.globalCompositeOperation = "color-dodge";
      g.fillStyle = "#383838";
      g.fillRect(0, 0, B, H);
    }
    g.globalCompositeOperation = "multiply";
    g.fillStyle = "#d4faf7";   // forsidens farge
    g.fillRect(0, 0, B, H);
    // litt mørkere, slitte kanter
    const rand = (x0, y0, x1, y1) => {
      const l = g.createLinearGradient(x0, y0, x1, y1);
      l.addColorStop(0, "rgba(95,150,150,.17)"); l.addColorStop(.12, "rgba(110,165,165,.07)");
      l.addColorStop(.45, "rgba(130,180,180,.02)"); l.addColorStop(1, "rgba(130,180,180,0)");
      g.fillStyle = l;
      g.fillRect(0, 0, B, H);
    };
    rand(B, 0, B - 130, 0); rand(0, 0, 0, 110); rand(0, H, 0, H - 110);
    // noen svake aldersflekker
    let fro = 7;
    const tilf = () => (fro = (fro * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 46; i++) {
      const x = B - Math.pow(tilf(), 1.5) * B, y = tilf() * H, rad = 2 + Math.pow(tilf(), 3) * 26;
      const f = g.createRadialGradient(x, y, 0, x, y, rad);
      const a = rad < 8 ? .13 : .06;
      f.addColorStop(0, `rgba(80,125,125,${a})`); f.addColorStop(.6, `rgba(80,125,125,${a * .5})`); f.addColorStop(1, "rgba(80,125,125,0)");
      g.fillStyle = f;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }

  let B = 0, H = 0, dpr = 1;
  let blar = false;

  const storrelse = () => Math.max(BLAD.hjorneMobil, Math.min(BLAD.hjorne, B * .155));
  const hvile = () => {
    const a = storrelse();
    return [B - a, a * .89];
  };

  /* Papiret rulles rundt en tenkt sylinder med radius R. P er der hjørnet er nå. */
  function brett(P, R) {
    const dx = B - P[0], dy = -P[1], L = Math.hypot(dx, dy);
    const n = [dx / L, dy / L];
    R = Math.min(R, L / 4.2);
    const t0 = B * n[0] - (L + Math.PI * R) / 2;     // her begynner papiret å bøye seg
    const avst = (p) => p[0] * n[0] + p[1] * n[1] - t0;
    const flytt = (p) => {
      const d = avst(p);
      if (d <= 0) return p;
      const x = d < Math.PI * R ? R * Math.sin(d / R) : Math.PI * R - d;
      return [p[0] + n[0] * (x - d), p[1] + n[1] * (x - d)];
    };
    // Del arket der papiret snur, og bøy hver del
    const ark = [[0, 0], [B, 0], [B, H], [0, H]], snu = Math.PI * R / 2;
    const del = (side) => {
      const ut = [];
      ark.forEach((p, i) => {
        const q = ark[(i + 1) % 4], a = (avst(p) - snu) * side, b = (avst(q) - snu) * side;
        const k = a / (a - b), s = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
        if (a >= 0) ut.push(p);
        if ((a >= 0) !== (b >= 0)) ut.push(s);
      });
      const tett = [];
      ut.forEach((p, i) => {
        const q = ut[(i + 1) % ut.length], N = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 8) || 1;
        for (let k = 0; k < N; k++) {
          const s = [p[0] + (q[0] - p[0]) * k / N, p[1] + (q[1] - p[1]) * k / N];
          const m = flytt(s);
          if (side > 0) {   // litt ujevn, slitt kant
            const j = Math.max(0, Math.min((avst(s) - Math.PI * R) / 60, 1)) * (Math.sin(s[0] * .19 + s[1] * .23) + Math.sin(s[0] * .071 - s[1] * .083 + 2)) * .55;
            m[0] += j; m[1] += j;
          }
          tett.push(m);
        }
      });
      return tett;
    };
    return { n, R, t0, forside: del(-1), bakside: del(1) };
  }

  const sti = (pkt) => pkt.length ? "M" + pkt.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z" : "";

  function tegn(P = hvile(), R = storrelse() * .1, fart = 0) {
    if (!B) return;
    const f = brett(P, R), n = f.n;
    const hele = `M0 0H${B}V${H}H0Z`;
    const synlig = hele + sti(f.forside);
    bak.style.clipPath = `path(evenodd, "${synlig}")`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, B, H);
    const langs = (fra, til, stopp) => {   // fargeovergang på tvers av bretten
      const g = ctx.createLinearGradient(n[0] * fra, n[1] * fra, n[0] * til, n[1] * til);
      stopp.forEach(([s, c]) => g.addColorStop(s, c));
      return g;
    };
    const kant = f.t0 + f.R;

    // Skygge på arket under, innerst ved bretten
    const bred = 20 + f.R * 1.7;
    ctx.save();
    ctx.clip(new Path2D(synlig), "evenodd");
    ctx.fillStyle = langs(kant - 2, kant + bred, [[0, "rgba(30,40,50,.34)"], [.3, "rgba(30,40,50,.16)"], [.65, "rgba(30,40,50,.05)"], [1, "rgba(30,40,50,0)"]]);
    ctx.fillRect(0, 0, B, H);
    ctx.restore();

    if (!f.bakside.length) return;
    const flik = new Path2D(sti(f.bakside));

    // Skyggen den brettede delen kaster på forsiden
    ctx.save();
    ctx.clip(new Path2D(sti(f.forside)));
    ctx.shadowColor = "rgba(35,40,45,.50)";
    ctx.shadowBlur = (11 + f.R * .7) * dpr;
    ctx.shadowOffsetX = (-1 - f.R * .12) * dpr;
    ctx.shadowOffsetY = (4 + f.R * .24) * dpr;
    ctx.fillStyle = "#9fc4c1";
    ctx.fill(flik);
    ctx.restore();

    // Tykkelsen: snittkanten på papiret synes under og til venstre for fliken
    const tykk = BLAD.tykkelse;
    for (let i = Math.ceil(tykk * 2); i > 0; i--) {
      const k = i / Math.ceil(tykk * 2);
      ctx.save();
      ctx.clip(new Path2D(hele));
      ctx.translate(-tykk * .45 * k, tykk * k);
      ctx.fillStyle = k === 1 ? "#6c9694" : i % 2 ? "#c4e4e1" : "#aed3d0";
      ctx.fill(flik);
      ctx.restore();
    }

    // Baksiden av papiret. Teksturen speiles om bretten, så den følger arket.
    ctx.save();
    ctx.clip(flik);
    ctx.fillStyle = "#cff5f2";
    ctx.fillRect(0, 0, B, H);
    const [a, b] = n, m = 2 * f.t0 + Math.PI * f.R;
    ctx.save();
    ctx.transform(1 - 2 * a * a, -2 * a * b, -2 * a * b, 1 - 2 * b * b, a * m, b * m);
    ctx.drawImage(gammelt, 0, 0, B, H);
    ctx.restore();
    // Matt papir: bare en rolig skygge der det bøyer seg, ingen blank stripe
    ctx.fillStyle = langs(kant, kant - f.R * 3 - 20, [
      [0, "rgba(22,58,64,.34)"], [.08, "rgba(22,58,64,.21)"], [.2, "rgba(22,58,64,.10)"],
      [.36, "rgba(22,58,64,.035)"], [.55, "rgba(22,58,64,0)"], [1, "rgba(22,58,64,.015)"],
    ]);
    ctx.fillRect(0, 0, B, H);
    ctx.restore();

    // Papirkanten
    ctx.strokeStyle = "rgba(70,120,120,.38)";
    ctx.lineWidth = 1;
    ctx.stroke(flik);

    if (!blar) plasser(f, P);
  }

  // Teksten og lenken følger hjørnet
  function plasser(f, P) {
    const dybde = B * f.n[0] - (f.t0 + f.R);
    const h = dybde * .63;
    tekst.style.left = B - f.n[0] * h + "px";
    tekst.style.top = -f.n[1] * h + "px";
    tekst.style.width = storrelse() * .6 + "px";
    tekst.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(f.n[0], -f.n[1])}rad)`;
    const s = storrelse() * 1.5, x0 = B - s;
    lenke.style.width = lenke.style.height = s + "px";
    const topp = (f.t0 + f.R) / f.n[0], side = (f.t0 + f.R - B * f.n[0]) / f.n[1];
    lenke.style.clipPath = `polygon(100% 0, ${topp - x0}px 0, ${P[0] - x0}px ${P[1]}px, 100% ${side}px)`;
  }

  function mal() {
    if (blar) return;
    const r = bak.getBoundingClientRect();
    B = r.width; H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    lerret.width = Math.round(B * dpr);
    lerret.height = Math.round(H * dpr);
    lagBakside();
    tegn();
  }

  // Bare teksten vokser når musen er over (se .blad-tekst i css/style.css)
  const over = (paa) => bak.classList.toggle("over", paa);
  lenke.addEventListener("pointerenter", () => { hentRamme(); over(true); });
  lenke.addEventListener("pointerleave", () => over(false));
  lenke.addEventListener("focus", () => lenke.matches(":focus-visible") && over(true));
  lenke.addEventListener("blur", () => over(false));

  // Siden under lastes stille i bakgrunnen, så den er klar under arket
  let ramme = null;
  function hentRamme() {
    if (ramme || iRamme || rolig.matches) return;
    ramme = document.createElement("iframe");
    ramme.src = TIL.ramme;
    ramme.tabIndex = -1;
    ramme.title = TIL.navn;
    bak.prepend(ramme);
  }
  window.addEventListener("load", () => setTimeout(hentRamme, 600));

  const stopp = (e) => e.preventDefault();
  function bla() {
    if (blar) return;
    hentRamme();
    const fra = hvile(), R0 = storrelse() * .1;
    blar = true;
    ["wheel", "touchmove", "keydown"].forEach((t) => window.addEventListener(t, stopp, { passive: false }));
    bak.classList.add("blar");
    lenke.style.pointerEvents = "none";
    const R1 = Math.min(125, B * .095), hoyde = Math.min(B, H) * .42;
    const scroll0 = window.scrollY;
    let start = 0;
    requestAnimationFrame(function steg(naa) {
      if (!blar) return;
      // Har man scrollet litt ned, glir siden først opp til toppen, der hjørnet er
      if (window.scrollY > 0) {
        start = start || naa;
        const s = Math.min((naa - start) / 280, 1);
        window.scrollTo({ top: s < 1 ? scroll0 * (1 - s) * (1 - s) : 0, behavior: "instant" });
        if (s === 1) start = 0;
        return requestAnimationFrame(steg);
      }
      start = start || naa;
      const t = Math.min((naa - start) / BLAD.varighet, 1);
      const u = t < .5 ? 4 * t * t * t * .5 + t * t : 1 - (Math.pow(2 - 2 * t, 3) * .25 + Math.pow(2 - 2 * t, 2) * .25);   // rolig start, rolig slutt
      const P = [fra[0] + (-B * 1.04 - fra[0]) * u, fra[1] * (1 - u) + hoyde * Math.sin(Math.PI * u)];
      tegn(P, R0 + (R1 - R0) * Math.sin(Math.PI * Math.min(u * 1.1, 1) / 2));
      if (t < 1) return requestAnimationFrame(steg);
      ctx.clearRect(0, 0, B, H);
      bak.style.clipPath = "none";
      try { sessionStorage.setItem("bladd", "1"); } catch (e) {}
      location.href = MAL;
    });
  }

  // Alle lenker til den andre siden blar om (også navnet på forsiden)
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a");
    if (!a || a.getAttribute("href") !== MAL) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rolig.matches) return;
    e.preventDefault();
    bla();
  });

  // Kommer man tilbake med nettleserens tilbakeknapp, ligger forsiden på plass igjen
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    blar = false; over(false);
    ["wheel", "touchmove", "keydown"].forEach((t) => window.removeEventListener(t, stopp));
    bak.classList.remove("blar");
    lenke.style.pointerEvents = "";
    mal();
  });

  new ResizeObserver(mal).observe(bak);
  mal();
})();
