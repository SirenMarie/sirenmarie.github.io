/*
  Kulepennskriften rundt barnet på forsiden blir skrevet med en gang man kommer inn på siden.
  Pennen følger midtlinjen i strekene, slik man skriver for hånd: den går langs streken,
  velger den retningen som fortsetter rettest i hvert veiskille, løfter seg når streken
  er slutt, og fortsetter på neste.
  Pennen skriver hele teksten ferdig i jevnt tempo, og så blir teksten stående.
  Mens skriften gjøres klar (et halvt sekund eller så), er bildet skjult, så teksten ikke blinker.
  For den som har slått av animasjoner, står teksten der fra start.

  Teksten er en del av img/meg-ny.webp. Det som er blå skrift utenfor barnet
  (img/meg-maske.png, hvitt = barnet), regnes som teksten.

  Vil du justere? Endre tallene her:
*/
const SKRIFT = {
  sekunder: 8,      // hvor lang tid pennen bruker på hele teksten (omtrent som når et menneske skriver)
  loft: 25,         // hvor lang tid pennen bruker på å flytte seg til neste bokstav (i px strek)
};

(function () {
  const img = document.querySelector(".portrait > img");
  if (!img) return;
  const holder = img.parentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // Skjul bildet til skriften er klar; vis det vanlige bildet om noe går galt eller tar for lang tid
  holder.classList.add("skrift-venter");
  let forSent = false;
  const visVanlig = () => { forSent = true; holder.classList.remove("skrift-venter"); };
  const nodstopp = setTimeout(visVanlig, 4000);

  // Linjen teksten følger, fra «En» nede til venstre, over luen og ned til «intelligens.» (px i meg-ny.webp).
  // Den bestemmer rekkefølgen bokstavene skrives i.
  const LINJE = [
    [220, 395], [216, 300], [220, 240], [250, 180], [285, 122], [322, 80], [390, 52], [465, 88],
    [520, 132], [546, 182], [568, 240], [576, 300], [580, 350], [592, 400], [650, 448], [702, 492],
    [736, 532], [752, 585], [762, 645], [766, 705], [766, 780], [780, 850], [780, 905], [768, 945],
    [744, 985], [705, 1045],
  ];
  function langsLinjen(x, y) {
    let best = 1e9, s = 0, l = 0;
    for (let i = 0; i < LINJE.length - 1; i++) {
      const [ax, ay] = LINJE[i], [bx, by] = LINJE[i + 1];
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (len * len)));
      const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      if (d < best) { best = d; s = l + len * t; }
      l += len;
    }
    return s;
  }

  // Finn ut når hver blekkprikk skal komme: pennen starter i begynnelsen av hver
  // sammenhengende strek og følger blekket derfra, én bit om gangen.
  function lagTidskart(bilde, maske) {
    const W = bilde.naturalWidth, H = bilde.naturalHeight;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(bilde, 0, 0);
    const p = x.getImageData(0, 0, W, H).data;
    x.clearRect(0, 0, W, H);
    x.drawImage(maske, 0, 0, W, H);
    const m = x.getImageData(0, 0, W, H).data;

    const blekk = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) {
      const a = p[i * 4 + 3];
      if (a < 12 || m[i * 4] > 110) continue;
      const bla = (p[i * 4 + 2] - Math.max(p[i * 4], p[i * 4 + 1])) / a;
      if (bla > .05) blekk[i] = 1;
    }

    // Sammenhengende streker
    const del = new Int32Array(W * H).fill(-1);
    const deler = [];
    const ko = new Int32Array(W * H);
    for (let i = 0; i < W * H; i++) {
      if (!blekk[i] || del[i] >= 0) continue;
      const nr = deler.length;
      let h = 0, t = 0, start = i, minS = 1e9;
      ko[t++] = i; del[i] = nr;
      while (h < t) {
        const j = ko[h++], jx = j % W, jy = (j / W) | 0;
        const s = langsLinjen(jx, jy);
        if (s < minS) { minS = s; start = j; }
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = jx + dx, ny = jy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const n = ny * W + nx;
          if (blekk[n] && del[n] < 0) { del[n] = nr; ko[t++] = n; }
        }
      }
      deler.push({ start, minS, nr });
    }
    deler.sort((a, b) => a.minS - b.minS);

    // Midtlinjen i hver strek (tynner blekket ned til én piksel bredde), så pennen kan følge den
    const skjelett = blekk.slice();
    const N8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
    const O8 = N8.map(([dx, dy]) => dy * W + dx);
    let liste = [];
    for (let i = W; i < W * H - W; i++) if (skjelett[i] && i % W > 0 && i % W < W - 1) liste.push(i);
    const nb = new Uint8Array(8);
    for (let endret = true; endret;) {
      endret = false;
      for (let fase = 0; fase < 2; fase++) {
        const fjern = [];
        for (const i of liste) {
          let b = 0;
          for (let k = 0; k < 8; k++) { nb[k] = skjelett[i + O8[k]]; b += nb[k]; }
          if (b < 2 || b > 6) continue;
          let a = 0;
          for (let k = 0; k < 8; k++) if (!nb[k] && nb[(k + 1) & 7]) a++;
          if (a !== 1) continue;
          if (fase === 0 ? (nb[0] * nb[2] * nb[4] || nb[2] * nb[4] * nb[6]) : (nb[0] * nb[2] * nb[6] || nb[0] * nb[4] * nb[6])) continue;
          fjern.push(i);
        }
        for (const i of fjern) skjelett[i] = 0;
        if (fjern.length) { endret = true; liste = liste.filter((i) => skjelett[i]); }
      }
    }

    // Pennen går langs midtlinjen i hver strek, fra der den begynner. I et veiskille velger den
    // retningen som fortsetter rettest, slik hånden gjør. Når streken er slutt, løfter den pennen
    // og flytter seg til nærmeste bit som ikke er skrevet ennå.
    const tid = new Float32Array(W * H).fill(-1);
    let klokke = 0;
    for (const d of deler) {
      const punkter = [];
      // finn midtlinje-punktene i denne streken
      let h = 0, t = 0;
      ko[t++] = d.start;
      const besokt = new Set([d.start]);
      while (h < t) {
        const j = ko[h++], jx = j % W, jy = (j / W) | 0;
        if (skjelett[j]) punkter.push(j);
        for (const [dx, dy] of N8) {
          const n = (jy + dy) * W + jx + dx;
          if (blekk[n] && del[n] === del[d.start] && !besokt.has(n)) { besokt.add(n); ko[t++] = n; }
        }
      }
      if (!punkter.length) punkter.push(d.start);
      const igjen = new Set(punkter);
      const sAv = new Map(punkter.map((p) => [p, langsLinjen(p % W, (p / W) | 0)]));
      // start der streken begynner langs teksten
      let naa = punkter[0], bestS = 1e9;
      for (const p of punkter) { const s = sAv.get(p); if (s < bestS) { bestS = s; naa = p; } }
      let retning = [0, 0];
      tid[naa] = klokke; igjen.delete(naa);
      while (igjen.size) {
        const nx = naa % W, ny = (naa / W) | 0;
        let neste = -1, best = -9;
        for (const [dx, dy] of N8) {
          const n = (ny + dy) * W + nx + dx;
          if (!igjen.has(n)) continue;
          const l = Math.hypot(dx, dy);
          // rettest mulig, og helst fremover i teksten
          const rett = (dx * retning[0] + dy * retning[1]) / l + .35 * Math.sign(sAv.get(n) - sAv.get(naa));
          if (rett > best) { best = rett; neste = n; }
        }
        let steg;
        if (neste >= 0) {
          steg = Math.hypot((neste % W) - nx, ((neste / W) | 0) - ny);
        } else {
          // pennen løftes og settes ned der det som gjenstår begynner, lengst bak i teksten
          let smin = 1e9;
          for (const p of igjen) { const s = sAv.get(p); if (s < smin) { smin = s; neste = p; } }
          const dmin = Math.hypot((neste % W) - nx, ((neste / W) | 0) - ny);
          steg = Math.min(dmin, 40) * .6;
        }
        if (steg > 2) retning = [0, 0];   // ny strek: ingen retning å fortsette i
        const ex = (neste % W) - nx, ey = ((neste / W) | 0) - ny, el = Math.hypot(ex, ey) || 1;
        // retningen glattes litt, så små hakk i midtlinjen ikke får pennen til å snu
        retning = [retning[0] * .6 + ex / el * .4, retning[1] * .6 + ey / el * .4];
        klokke += steg;
        tid[neste] = klokke;
        igjen.delete(neste);
        naa = neste;
      }
      // resten av blekket i streken kommer når pennen passerer nærmeste punkt på midtlinjen
      h = 0; t = 0;
      for (const p of punkter) ko[t++] = p;
      while (h < t) {
        const j = ko[h++], jx = j % W, jy = (j / W) | 0;
        for (const [dx, dy] of N8) {
          const n = (jy + dy) * W + jx + dx;
          if (blekk[n] && del[n] === del[d.start] && tid[n] < 0) { tid[n] = tid[j]; ko[t++] = n; }
        }
      }
      klokke += SKRIFT.loft;
    }

    // Kantene rundt blekket får samme tid som blekket ved siden av, så bokstavene blir myke
    for (let runde = 0; runde < 2; runde++) {
      const forrige = tid.slice();
      for (let y = 1; y < H - 1; y++) for (let xx = 1; xx < W - 1; xx++) {
        const i = y * W + xx;
        if (forrige[i] >= 0) continue;
        let b = 1e9;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const v = forrige[i + dy * W + dx];
          if (v >= 0 && v < b) b = v;
        }
        if (b < 1e9) tid[i] = b;
      }
    }

    // Pakk tiden i et bilde (16 bit: rød og grønn). Blå = 255 der det ikke er skrift.
    const ut = new Uint8Array(W * H * 4);
    for (let i = 0; i < W * H; i++) {
      ut[i * 4 + 3] = 255;
      if (tid[i] < 0) { ut[i * 4 + 2] = 255; continue; }
      const v = Math.round(tid[i] / klokke * 65535);
      ut[i * 4] = v >> 8;
      ut[i * 4 + 1] = v & 255;
    }
    return { data: ut, W, H, klokke };
  }

  const VERT = `#version 300 es
  in vec2 pos; out vec2 v;
  void main() { v = vec2(pos.x, -pos.y) * .5 + .5; gl_Position = vec4(pos, 0., 1.); }`;

  const FRAG = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 outColor;
  uniform sampler2D tex, tidskart;
  uniform float skrevet;   // hvor langt pennen har kommet (0–1)
  uniform float fersk;     // hvor lang den ferske, mørkere blekkstreken bak pennen er (0–1)

  void main() {
    vec4 c = texture(tex, v, -.5);
    vec4 k = texture(tidskart, v);
    if (k.b > .5) { outColor = c; return; }          // ikke skrift: barnet, som vanlig
    float t = (k.r * 255. * 256. + k.g * 255.) / 65535.;
    if (t > skrevet) { outColor = vec4(0.); return; } // ikke skrevet ennå
    // Rett bak pennen er blekket litt mørkere, som fersk kulepenn
    float f = 1. - smoothstep(0., fersk, skrevet - t);
    c.rgb *= 1. - .3 * f * step(skrevet, .999);
    outColor = c;
  }`;

  const last = (src) => new Promise((ok, feil) => { const b = new Image(); b.onload = () => ok(b); b.onerror = feil; b.src = src; });

  async function start() {
    if (!img.complete || !img.naturalWidth) await new Promise((ok) => img.addEventListener("load", ok, { once: true }));
    const maske = await last("img/meg-maske.png");
    const kart = lagTidskart(img, maske);

    const lerret = document.createElement("canvas");
    const gl = lerret.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) { visVanlig(); return; }
    const prog = gl.createProgram();
    for (const [type, kode] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, kode);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("Skrift:", gl.getProgramInfoLog(prog)); visVanlig(); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, kart.W, kart.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, kart.data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const u = (n) => gl.getUniformLocation(prog, n);
    gl.uniform1i(u("tex"), 0);
    gl.uniform1i(u("tidskart"), 1);
    gl.uniform1f(u("fersk"), 60 / kart.klokke);
    const uSkrevet = u("skrevet");

    if (forSent) return; // teksten vises allerede vanlig; ikke la den forsvinne og skrives på nytt
    clearTimeout(nodstopp);
    lerret.className = "skrift";
    lerret.setAttribute("aria-hidden", "true");
    img.after(lerret);

    let naa = 0, raf = 0, sist = 0;
    function tegn() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(img.clientWidth * dpr), ch = Math.round(img.clientHeight * dpr);
      if (!cw) return;
      if (lerret.width !== cw || lerret.height !== ch) { lerret.width = cw; lerret.height = ch; }
      gl.viewport(0, 0, cw, ch);
      gl.uniform1f(uSkrevet, naa >= 1 ? 1.01 : naa);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // Pennen skriver i jevnt tempo til teksten er ferdig
    function tikk(t) {
      const dt = Math.min((t - sist) / 1000, 1 / 20);
      sist = t;
      naa = Math.min(1, naa + dt / SKRIFT.sekunder);
      tegn();
      raf = naa < 1 ? requestAnimationFrame(tikk) : 0;
    }
    tegn();
    holder.classList.add("skrift-klar");
    holder.classList.remove("skrift-venter");
    clearTimeout(nodstopp);
    new ResizeObserver(() => { if (!raf) tegn(); }).observe(img);
    lerret.addEventListener("webglcontextlost", () => { lerret.remove(); holder.classList.remove("skrift-klar"); });

    // Pennen begynner å skrive med en gang
    sist = performance.now();
    raf = requestAnimationFrame(tikk);
  }
  start().catch((e) => { console.warn("Skrift:", e); visVanlig(); });
})();
