/*
  Vind i bokstavene i navnet (forsiden) og i de løse trådene på fotoet (Om meg).
  Det blåser bare der musen er, og løyer når den drar videre.
  Klistremerkene har sin egen vind i js/papir.js.

  Vil du justere? Endre tallene her:
*/
const VIND_NAVN = {
  styrke: 1,     // hvor mye papirbitene beveger seg (0.5 = lite, 2 = mye)
  fart: 1,       // hvor raskt de blafrer
  bredde: .75,   // hvor mange nabobokstaver som blir med (0.4 = bare den ene, 1.5 = flere)
};
const VIND_TRAAD = {
  styrke: 1,     // hvor langt trådene svinger
  fart: 1,       // hvor raskt de svinger
};

(function () {
  const rolig = matchMedia("(prefers-reduced-motion: reduce)");
  const VERT = `#version 300 es
  in vec2 pos; out vec2 v;
  void main() { v = vec2(pos.x, -pos.y) * .5 + .5; gl_Position = vec4(pos, 0., 1.); }`;

  // Et lerret som tegner ett bilde med en egen bevegelse
  function lagLerret(frag, bilde, vert = VERT) {
    const lerret = document.createElement("canvas");
    const gl = lerret.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [type, kode] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, kode);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("Vind:", gl.getProgramInfoLog(prog));
      return null;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(prog, "pos");
    if (pos >= 0) {
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bilde);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    lerret.setAttribute("aria-hidden", "true");
    const l = {
      lerret, gl,
      u: (navn) => gl.getUniformLocation(prog, navn),
      a: (navn) => gl.getAttribLocation(prog, navn),
      // Tilpasser lerretet til størrelsen på siden
      klar() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const b = Math.round(lerret.clientWidth * dpr), h = Math.round(lerret.clientHeight * dpr);
        if (!b || !h) return false;
        if (lerret.width !== b || lerret.height !== h) { lerret.width = b; lerret.height = h; }
        gl.viewport(0, 0, b, h);
        return true;
      },
      tegn() { if (l.klar()) gl.drawArrays(gl.TRIANGLES, 0, 3); },
    };
    return l;
  }

  // Vinden i bokstavene: én styrke og én egen rytme for hver av dem.
  // Bildet ligger fremme når det er stille, lerretet bare mens det blåser.
  function lagVind(antall, opp, ned, fart, tegn, vis) {
    const maal = new Float32Array(antall), vind = new Float32Array(antall), naa = new Float32Array(antall);
    const fase = Float32Array.from({ length: antall }, () => Math.random() * 20);
    let raf = 0, sist = 0, tid = 0;
    function tikk(t) {
      const dt = Math.max(0, Math.min((t - sist) / 1000, 1 / 20));
      sist = t;
      tid += dt;
      let stille = true;
      for (let i = 0; i < antall; i++) {
        vind[i] += (maal[i] - vind[i]) * (1 - Math.exp(-(maal[i] > vind[i] ? opp : ned) * dt));
        if (maal[i] || vind[i] > .004) stille = false; else vind[i] = 0;
        fase[i] += dt * fart * (.55 + .45 * vind[i]);
        // små kast, så bevegelsen ikke blir jevn og mekanisk
        naa[i] = vind[i] * (.78 + .3 * Math.sin(tid * 2.6 + i * 1.7) * Math.sin(tid * 1.1 + i + 2) + .12 * Math.sin(tid * 6.3 + i * 2.9));
      }
      tegn(naa, fase);
      vis(!stille);
      raf = stille ? 0 : requestAnimationFrame(tikk);
    }
    return (styrker) => {
      for (let i = 0; i < antall; i++) maal[i] = styrker && !rolig.matches ? styrker[i] : 0;
      if (!raf && maal.some((m) => m > 0)) { sist = performance.now(); raf = requestAnimationFrame(tikk); }
    };
  }

  const last = async (src) => { const b = new Image(); b.src = src; await b.decode(); return b; };

  /* ---------- Bokstavene i navnet ---------- */

  // Hvor hver bokstav står i navn.webp (venstre, høyre). I navn-bokstaver.webp er de
  // samme bitene skilt fra hverandre med 40 px luft, så de kan bevege seg hver for seg.
  // «Marie» står MELLOM px lenger til høyre i navn-2.webp enn i atlaset.
  const MELLOM = 70, BREDDE = 2000 + MELLOM;
  const BITER = [[24, 243], [245, 377], [379, 557], [555, 776], [772, 992], [1003, 1223], [1221, 1417], [1419, 1602], [1598, 1774], [1769, 1982]]
    .map(([a, b], i) => i < 5 ? [a, b] : [a + MELLOM, b + MELLOM]);

  const FRAG_NAVN = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 ut;
  uniform sampler2D tex;
  uniform vec2 biter[10];
  uniform float vind[10];
  uniform float fase[10];
  uniform float styrke;
  const vec2 ATLAS = vec2(2440., 340.);
  const float MELLOM = 70., BREDDE = 2070.;

  // Hvor mye papirbiten løfter seg: limt øverst, løs nederst og i hjørnene
  float bolge(vec2 p, float f, float w) {
    float los = smoothstep(-.02, 1.05, p.y + .22 * abs(p.x));
    float a = sin(f + 1.5 * p.x + 1.1 * p.y);
    float b = sin(1.71 * f - 2.1 * p.x + 1.6 * p.y + 1.3);
    float c = sin(2.63 * f + 2.7 * p.x - 1.1 * p.y + 4.);
    return w * styrke * 24. * los * (.4 + .5 * a + .35 * b + .18 * c);
  }
  vec4 papir(int i, vec2 x, float bias) {
    vec2 q = vec2(x.x + float(i + 1) * 40. - (i < 5 ? 0. : MELLOM), x.y - 170.);
    float inne = step(biter[i].x - 18., x.x) * step(x.x, biter[i].y + 18.) * step(0., q.y) * step(q.y, ATLAS.y);
    return texture(tex, q / ATLAS, bias) * inne;
  }
  void main() {
    // samme mål som navn-2.webp, med 3 % luft i hver side
    vec2 x = vec2(v.x * BREDDE * 1.06 - BREDDE * .03, v.y * 667.);
    ut = vec4(0.);
    for (int i = 0; i < 10; i++) {
      if (x.x < biter[i].x - 60. || x.x > biter[i].y + 60.) continue;
      float w = vind[i], f = fase[i];
      vec2 fest = vec2((biter[i].x + biter[i].y) * .5, 215.);
      // biten vipper litt rundt festet
      float r = w * styrke * .035 * (sin(.9 * f) + .5 * sin(1.63 * f + 2.));
      vec2 d = x - fest;
      d = vec2(d.x * cos(r) + d.y * sin(r), d.y * cos(r) - d.x * sin(r));
      vec2 p = vec2(d.x / 110., d.y / 260.), e = vec2(.02, 0.);
      float z = bolge(p, f, w);
      vec2 s = vec2((bolge(p + e.xy, f, w) - z) / 2.2, (bolge(p + e.yx, f, w) - z) / 5.2);
      vec2 q = fest + d + z * vec2(.16, .62);
      vec4 c = papir(i, q, -.6);
      float lys = dot(s, vec2(.75, .66)) * 1.5;
      c.rgb *= 1. + clamp(lys, -.35, 0.) * .85;
      c.rgb += (c.a - c.rgb) * clamp(lys, 0., .35) * .7;
      // skyggen blir synlig når biten løfter seg
      float h = max(z, 0.) / 24.;
      float sk = 0.;
      for (int k = 0; k < 10; k++) {
        float a = float(k) * 2.4, l = sqrt((float(k) + .5) / 10.) * (5. + 12. * h);
        sk += papir(i, q - vec2(4., 8.) * (.4 + 1.8 * h) + l * vec2(cos(a), sin(a)), 2.).a;
      }
      ut *= 1. - sk / 10. * .3 * min(w * 2., 1.) * smoothstep(0., .25, h) * (1. - c.a) * step(.001, ut.a);
      ut += vec4(0., 0., 0., sk / 10. * .26 * smoothstep(0., .3, h)) * (1. - c.a) * (1. - ut.a);
      ut = c + ut * (1. - c.a);
    }
  }`;

  async function navn() {
    const lenke = document.querySelector(".ransom[data-image]");
    const img = lenke && lenke.querySelector("img");
    if (!img) return;
    const l = lagLerret(FRAG_NAVN, await last("img/navn-bokstaver.webp"));
    if (!l) return;
    const { gl, u } = l, U = { vind: u("vind"), fase: u("fase") };
    gl.uniform2fv(u("biter"), new Float32Array(BITER.flat()));
    gl.uniform1f(u("styrke"), VIND_NAVN.styrke);
    l.lerret.className = "vind-navn";
    const ramme = document.createElement("span");
    ramme.className = "vind-ramme";
    img.replaceWith(ramme);
    ramme.append(img, l.lerret);

    const blaas = lagVind(10, 7, 2.6, 16 * VIND_NAVN.fart, (vind, fase) => {
      gl.uniform1fv(U.vind, vind);
      gl.uniform1fv(U.fase, fase);
      l.tegn();
    }, (paa) => ramme.classList.toggle("blaaser", paa));
    l.lerret.addEventListener("webglcontextlost", () => { l.lerret.remove(); ramme.classList.remove("blaaser"); });

    lenke.addEventListener("pointermove", (e) => {
      const r = img.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * BREDDE, y = (e.clientY - r.top) / r.height * 667;
      if (y < 150 || y > 520 || x < 0 || x > BREDDE) return blaas(null);
      blaas(BITER.map(([a, b]) => {
        const s = Math.exp(-(((x - (a + b) / 2) / (200 * VIND_NAVN.bredde)) ** 2));
        return s > .06 ? s : 0;
      }));
    });
    for (const h of ["pointerleave", "pointercancel"]) lenke.addEventListener(h, () => blaas(null));
  }

  /* ---------- De løse trådene på fotoet ---------- */

  // Hvor hver tråd går i om-meg-traad.webp (1840 × 2060), fra festet og ut til enden.
  // "hjorne" er hvilke tråder som tar vinden samtidig.
  const TRAADER = [
    { hjorne: 0, sti: [[521, 180], [502, 145], [467, 114], [439, 81], [409, 56], [369, 42], [313, 50], [246, 64], [196, 52], [145, 45], [69, 54]] },
    { hjorne: 0, sti: [[412, 262], [387, 311], [324, 342], [243, 362], [172, 391], [118, 445], [69, 531]] },
    { hjorne: 1, sti: [[462, 1742], [451, 1785], [443, 1814], [415, 1848], [374, 1872], [302, 1885], [235, 1903]] },
    { hjorne: 2, sti: [[1442, 1742], [1439, 1775], [1418, 1803], [1318, 1856], [1240, 1903], [1193, 1944], [1113, 1992], [1049, 2000], [966, 2000]] },
    { hjorne: 2, sti: [[1420, 1803], [1466, 1792], [1514, 1780], [1558, 1738], [1634, 1687], [1692, 1645], [1737, 1643], [1782, 1661], [1817, 1695]] },
  ];
  const HALV = 26;                 // halve bredden av stripen rundt hver tråd
  const VINDRETNING = [.35, -.94]; // vinden kommer nedenfra og litt fra venstre

  const VERT_TRAAD = `#version 300 es
  in vec4 punkt; in float ute; out vec2 uv;
  uniform vec2 skygge;
  void main() {
    uv = punkt.zw / vec2(1840., 2060.);
    vec2 p = (punkt.xy + skygge * ute + 120.) / vec2(2080., 2300.);
    gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
  }`;
  const FRAG_TRAAD = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 ut;
  uniform sampler2D tex;
  uniform float mork;
  void main() {
    ut = mork > 0. ? vec4(0., 0., 0., texture(tex, uv, 1.6).a * mork) : texture(tex, uv, -.5);
  }`;

  // Deler stien opp i jevne, korte ledd
  function delOpp(P, steg) {
    const fin = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < 24; j++) {
        const t = j / 24, u = t * t, w = u * t;
        fin.push([0, 1].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * w)));
      }
    }
    fin.push(P[P.length - 1]);
    // litt forbi enden, så hele tuppen blir med
    const [y, z] = fin.slice(-2), l = Math.hypot(z[0] - y[0], z[1] - y[1]);
    fin.push([z[0] + (z[0] - y[0]) / l * 14, z[1] + (z[1] - y[1]) / l * 14]);
    const ut = [fin[0]];
    let rest = steg;
    for (let i = 1; i < fin.length; i++) {
      let a = fin[i - 1], d = Math.hypot(fin[i][0] - a[0], fin[i][1] - a[1]);
      while (d >= rest) {
        a = [a[0] + (fin[i][0] - a[0]) * rest / d, a[1] + (fin[i][1] - a[1]) * rest / d];
        ut.push(a);
        d -= rest;
        rest = steg;
      }
      rest -= d;
    }
    return ut;
  }

  // Tilfeldig uro som aldri gjentar seg
  function uro(tau) {
    let n = 0;
    return (dt) => (n += -n * dt / tau + Math.sqrt(2 * dt / tau) * (Math.random() + Math.random() + Math.random() - 1.5) * 2);
  }
  // En fjær med demping: trekkes mot målet, svinger litt over og faller til ro
  function fjaer(w, demp) {
    const f = { q: 0, v: 0 };
    f.steg = (maal, dt) => { f.v += (w * w * (maal - f.q) - 2 * demp * w * f.v) * dt; f.q += f.v * dt; };
    return f;
  }

  async function traader() {
    const foto = document.querySelector(".foto"), img = foto && foto.querySelector(".traad");
    if (!img) return;
    const bilde = await last(img.src);
    const l = lagLerret(FRAG_TRAAD, bilde, VERT_TRAAD);
    if (!l) return;
    const { gl, u, lerret } = l, U = { skygge: u("skygge"), mork: u("mork") };
    lerret.className = "vind-traad";
    foto.append(lerret);

    const liste = TRAADER.map(({ hjorne, sti }) => {
      const P = delOpp(sti, 9), n = P.length, lengde = (n - 1) * 9;
      const vinkel = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
      // hvor hardt vinden tar tak, etter hvilken vei tråden ligger
      const e = P[n - 1], d = Math.hypot(e[0] - P[0][0], e[1] - P[0][1]);
      const tak = ((e[0] - P[0][0]) * VINDRETNING[1] - (e[1] - P[0][1]) * VINDRETNING[0]) / d;
      const w = 6.2 * Math.sqrt(400 / lengde) * VIND_TRAAD.fart;   // korte tråder svinger raskere
      return { hjorne, P, n, vinkel, tak, hel: fjaer(w, .24), tupp: fjaer(w * 2.3, .22), uro: uro(.45), smaa: uro(.16), data: new Float32Array(n * 2 * 5) };
    });
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const aP = l.a("punkt"), aU = l.a("ute");
    gl.enableVertexAttribArray(aP);
    gl.enableVertexAttribArray(aU);
    gl.vertexAttribPointer(aP, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(aU, 1, gl.FLOAT, false, 20, 16);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Bøyer tråden uten å strekke den: hvert ledd dreier litt mer enn det forrige
    function form(t, vind) {
      const { P, n, vinkel, data } = t;
      let x = P[0][0], y = P[0][1];
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1);
        const b = t.hel.q * s * (1.35 - .35 * s) + t.tupp.q * s * s * s;
        if (i) {
          const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], c = Math.cos(b), z = Math.sin(b);
          x += dx * c - dy * z;
          y += dx * z + dy * c;
        }
        const a = vinkel[i], nx = -Math.sin(a) * HALV, ny = Math.cos(a) * HALV;
        const mx = -Math.sin(a + b) * HALV, my = Math.cos(a + b) * HALV, loft = s * vind;
        data.set([x + mx, y + my, P[i][0] + nx, P[i][1] + ny, loft, x - mx, y - my, P[i][0] - nx, P[i][1] - ny, loft], i * 10);
      }
    }
    function tegn(vind) {
      if (!l.klar()) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const skygge of [true, false]) {
        gl.uniform2f(U.skygge, ...(skygge ? [5, 13] : [0, 0]));
        for (const t of liste) {
          const v = vind[t.hjorne];
          if (skygge && v < .01) continue;
          gl.uniform1f(U.mork, skygge ? .2 * v : 0);
          gl.bufferData(gl.ARRAY_BUFFER, t.data, gl.DYNAMIC_DRAW);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, t.n * 2);
        }
      }
    }

    const vind = [0, 0, 0], felles = [0, 1, 2].map(() => uro(.7));
    let paa = -1, raf = 0, sist = 0;
    function tikk(naa) {
      const dt = Math.max(0, Math.min((naa - sist) / 1000, 1 / 20)), N = Math.max(1, Math.ceil(dt * 240)), h = dt / N;
      sist = naa;
      let ro = true;
      for (let k = 0; k < N; k++) {
        const kast = felles.map((f) => f(h));
        for (let i = 0; i < 3; i++) vind[i] += ((i === paa ? 1 : 0) - vind[i]) * (1 - Math.exp(-(i === paa ? 4 : 2.2) * h));
        for (const t of liste) {
          const v = vind[t.hjorne] * VIND_TRAAD.styrke;
          const trykk = v * Math.max(-.35, .5 + .42 * kast[t.hjorne] + .3 * t.uro(h));
          t.hel.steg(t.tak * .34 * trykk, h);
          t.tupp.steg(t.tak * .12 * trykk + v * .13 * t.smaa(h), h);
        }
      }
      for (let i = 0; i < 3; i++) if (i === paa || vind[i] > .004) ro = false;
      for (const t of liste) if (Math.abs(t.hel.q) + Math.abs(t.tupp.q) > .003 || Math.abs(t.hel.v) + Math.abs(t.tupp.v) > .02) ro = false;
      for (const t of liste) form(t, vind[t.hjorne]);
      tegn(vind);
      foto.classList.toggle("blaaser", !ro);
      raf = ro ? 0 : requestAnimationFrame(tikk);
    }
    function blaas(hjorne) {
      paa = rolig.matches ? -1 : hjorne;
      if (!raf && paa >= 0) { sist = performance.now(); raf = requestAnimationFrame(tikk); }
    }
    lerret.addEventListener("webglcontextlost", () => { lerret.remove(); foto.classList.remove("blaaser"); });

    document.addEventListener("pointermove", (e) => {
      const r = img.getBoundingClientRect(), s = 1840 / r.width;
      const x = (e.clientX - r.left) * s, y = (e.clientY - r.top) * s;
      let naer = -1, best = (18 * s) ** 2;   // innen 18 px fra en tråd
      for (const t of liste) for (const [a, b] of t.P) {
        const d = (a - x) ** 2 + (b - y) ** 2;
        if (d < best) { best = d; naer = t.hjorne; }
      }
      blaas(naer);
    });
    for (const h of ["pointerleave", "pointercancel"]) document.documentElement.addEventListener(h, () => blaas(-1));
  }

  navn().catch(() => {});
  traader().catch(() => {});
})();
