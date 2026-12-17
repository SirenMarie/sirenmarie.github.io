/*
  Vind-effekten på klistremerkene: når musen er over et merke, blafrer papiret
  med små, kjappe bevegelser, som i lett vind. Papiret ligger helt stille der det
  er festet (teip, binders, stift) og rører seg mest i de løse kantene.
  Hvor hvert merke er festet, står under "fester" i js/projects.js.

  Vil du justere? Endre tallene her:
*/
const VIND = {
  styrke: 1,        // hvor mye papiret beveger seg (0.5 = nesten ingenting, 2 = mye)
  fart: 1,          // hvor raskt det blafrer (0.6 = roligere, 1.5 = enda raskere)
  lys: 1,           // hvor tydelig lys og skygge er i papiret
};

(function () {
  const PAD = 44; // luft rundt merket, så bølgene og skyggen får plass

  const VERT = `#version 300 es
  in vec2 pos; out vec2 v;
  void main() { v = pos * .5 + .5; gl_Position = vec4(pos, 0., 1.); }`;

  const FRAG = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 outColor;
  uniform sampler2D tex;
  uniform vec2 size;     // merkets størrelse
  uniform float pad;
  uniform float fase;    // hvor langt blafringen har kommet
  uniform vec2 fester[4];  // der papiret sitter fast
  uniform int antall;
  uniform float stiv;    // 0 = tynt papir, 1 = helt stiv plate

  // Et løst papir oppå merket (f.eks. polaroidbildet på Huggies-pappen)
  uniform bool harLapp;
  uniform vec2 lapp[4];      // hjørnene: oppe v., oppe h., nede h., nede v.
  uniform vec2 lappFest;     // der papiret er teipet
  uniform sampler2D bak;     // merket uten det løse papiret: det som skimter frem under
  uniform vec3 bakTone;      // fargejustering, så bakgrunnen går i ett med resten av merket
  uniform float vind;    // hvor mye det blåser nå (0 = vindstille)
  uniform float lys;

  // Hvor løst papiret er: 0 ved teip, binders og stift, 1 langt unna dem
  float lost(vec2 x) {
    float f = 1.;
    for (int i = 0; i < 4; i++) {
      if (i >= antall) break;
      f *= smoothstep(.15, .62, length(x - fester[i] * size) / size.x);
    }
    return f;
  }
  // Hvor høyt papiret løfter seg fra underlaget i et punkt. Hele den løse kanten
  // rister nesten samlet og fort, i stedet for at det går bølger gjennom papiret.
  float bolge(vec2 x) {
    // stive materialer rister mer samlet, så punktene på merket beveger seg i takt
    vec2 p = clamp(x / size, -.15, 1.15) * (1. - .8 * stiv);
    float a = sin(fase + 1.7 * p.x + 1.2 * p.y);
    float b = sin(1.71 * fase - 2.3 * p.x + 1.9 * p.y + 1.3);
    float c = sin(2.63 * fase + 3.1 * p.x - 1.1 * p.y + 4.);
    return vind * .034 * size.x * lost(x) * (.35 + .5 * a + .35 * b + .2 * c * (1. - stiv)) * (1. - stiv);
  }
  vec4 paper(vec2 x, float bias) {
    float z = bolge(x);
    vec2 uv = (x + z * vec2(.20, .58)) / size;
    vec2 in01 = step(vec2(0.), uv) * step(uv, vec2(1.));
    return texture(tex, uv, bias) * in01.x * in01.y;
  }

  // Hvor løst det løse papiret er: fast øverst (under logoen) og ved teipen
  float lappLos(vec2 c) {
    return smoothstep(lapp[0].y + .02, lapp[3].y, c.y / size.y)
         * smoothstep(.15, .56, length(c - lappFest * size) / size.x);
  }
  // Hvor høyt det løfter seg fra pappen. Aldri under null: det kan ikke blåse inn i pappen.
  float lappBolge(vec2 c) {
    vec2 p = c / size;
    float a = sin(.83 * fase + 3.2 * p.x - 2.1 * p.y + .6);
    float b = sin(1.37 * fase + 2.4 * p.x + 2.9 * p.y + 2.2);
    float d = sin(2.21 * fase - 4.1 * p.x + 1.7 * p.y);
    float h = .5 + .5 * a + .28 * b + .12 * d;
    h = .5 * (h + sqrt(h * h + .06));   // myk landing mot pappen
    return vind * .042 * size.x * lappLos(c) * h;
  }
  // Avstand til kanten av det løse papiret (negativ = innenfor)
  float kant(vec2 c, vec2 a, vec2 b) {
    vec2 e = normalize(b - a);
    return dot(c - a, vec2(-e.y, e.x));
  }
  float hjorne(float a, float b, float r) {
    vec2 q = vec2(a, b) + r;
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  }
  float lappAvstand(vec2 c) {
    float v = kant(c, lapp[0] * size, lapp[3] * size);
    float n = kant(c, lapp[3] * size, lapp[2] * size);
    float h = kant(c, lapp[2] * size, lapp[1] * size);
    float r = .013 * size.x;
    return max(hjorne(v, n, r), hjorne(h, n, r));
  }
  // Merket med det løse papiret lagt oppå
  vec4 medLapp(vec2 x) {
    vec4 flat_ = paper(x, -.6);
    vec2 c = x + bolge(x) * vec2(.20, .58);
    float z = lappBolge(c);
    float igang = smoothstep(0., .25, vind) * smoothstep(0., .06, lappLos(c));
    if (!harLapp || igang == 0.) return flat_;

    // underlaget: bakgrunnsbildet under papiret og litt utenfor, så den
    // fotograferte skyggen rundt papiret ikke blir liggende igjen når det løfter seg
    vec4 papp = texture(tex, c / size, -.6);
    vec4 under = texture(bak, c / size, -.6);
    under.rgb *= bakTone;
    papp = mix(papp, under, smoothstep(.022, .012, lappAvstand(c) / size.x));

    // Skyggen papiret kaster på pappen. Når papiret ligger nede, er den lik den
    // fotograferte: mørk helt inntil kanten og borte etter noen få piksler. Jo høyere
    // papiret løftes, jo lenger ned faller den, og jo mykere og svakere blir den.
    vec2 flytt = z * vec2(-.30, .55);
    float l = z / size.x;
    vec2 fall = vec2(.0006 + .10 * l, .0040 + .42 * l);
    float uskarp = .0052 + .30 * l;
    float sk = 1. / (1. + exp(1.7 * (lappAvstand(c + flytt - fall * size.x) / size.x) / uskarp));
    sk *= .75 / (1. + 26. * l);
    papp.rgb *= 1. - sk * vec3(.92, 1., 1.05);   // varm skygge, som på bildet

    // selve papiret, med lys og skygge i bøyen
    vec2 q = c + flytt;
    vec4 ark = texture(tex, q / size, -.6);
    vec2 e = vec2(1.5, 0.);
    vec2 s = vec2(lappBolge(c + e.xy) - lappBolge(c - e.xy), lappBolge(c + e.yx) - lappBolge(c - e.yx)) / 3.;
    float lj = dot(s, vec2(.75, .66)) * .7 * lys;
    ark.rgb *= 1. + clamp(lj, -.4, 0.) * .8;
    ark.rgb += (ark.a - ark.rgb) * clamp(lj, 0., .4) * .9;

    return mix(flat_, mix(papp, ark, smoothstep(.6, -.6, lappAvstand(q))), igang);
  }

  void main() {
    vec2 x = vec2(v.x, 1. - v.y) * (size + 2. * pad) - pad;
    vec2 e = vec2(1.5, 0.);
    float z = bolge(x);
    vec2 slope = vec2(bolge(x + e.xy) - bolge(x - e.xy), bolge(x + e.yx) - bolge(x - e.yx)) / 3.;

    // Lys fra øverst til venstre: bølgene får en lys og en litt mørkere side
    float light = dot(slope, vec2(.75, .66)) * .7 * lys;
    vec4 c = medLapp(x);
    c.rgb *= 1. + max(light, -.4) * step(light, 0.) * .8;
    c.rgb += (c.a - c.rgb) * clamp(light, 0., .4) * .9;

    // Skyggen flytter seg litt ut når papiret løftes, og trekker seg inn når det synker
    float lift = clamp(1. + z * .08, .45, 2.4);
    vec2 offset = vec2(2., 4.) * lift;
    float blur = 3. + 5.5 * lift;
    float sh = 0.;
    for (int i = 0; i < 28; i++) {
      float k = sqrt((float(i) + .5) / 28.), a = float(i) * 2.39996;
      sh += paper(x - offset + blur * k * vec2(cos(a), sin(a)), 2.).a;
    }
    sh = sh / 28. * .22;

    outColor = c + vec4(0., 0., 0., sh) * (1. - c.a);
  }`;

  function makePaper(img, fester, stiv, lapp, bak) {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return null;

    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("Vind-effekt:", gl.getProgramInfoLog(prog));
      return null;
    }
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const lastBilde = (bilde, plass) => {
      gl.activeTexture(gl.TEXTURE0 + plass);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bilde);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    lastBilde(img, 0);
    if (lapp) lastBilde(bak, 1);

    const u = (n) => gl.getUniformLocation(prog, n);
    const U = { size: u("size"), pad: u("pad"), fase: u("fase"), vind: u("vind"), lys: u("lys"), fester: u("fester"), antall: u("antall"), stiv: u("stiv"),
      harLapp: u("harLapp"), lapp: u("lapp"), lappFest: u("lappFest"), bak: u("bak"), bakTone: u("bakTone") };

    gl.uniform2fv(U.fester, new Float32Array(fester.flat()));
    gl.uniform1i(U.antall, fester.length);
    gl.uniform1f(U.stiv, stiv);
    gl.uniform1i(U.harLapp, lapp ? 1 : 0);
    if (lapp) {
      gl.uniform2fv(U.lapp, new Float32Array(lapp.hjorner.flat()));
      gl.uniform2f(U.lappFest, ...lapp.teip);
      gl.uniform1i(U.bak, 1);
      gl.uniform3f(U.bakTone, ...(lapp.tone || [1, 1, 1]));
    }

    return {
      canvas,
      draw(w, h, fase, vind) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cw = Math.round((w + 2 * PAD) * dpr), ch = Math.round((h + 2 * PAD) * dpr);
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        gl.viewport(0, 0, cw, ch);
        gl.uniform2f(U.size, w, h);
        gl.uniform1f(U.pad, PAD);
        gl.uniform1f(U.fase, fase);
        gl.uniform1f(U.vind, vind * VIND.styrke);
        gl.uniform1f(U.lys, VIND.lys);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }

  window.blafrendePapir = function (sticker, fester = [[.5, .1]], stiv = 0, lapp = null) {
    const img = sticker.querySelector("img");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const s = { vind: 0, target: 0, fase: Math.random() * 6, tid: Math.random() * 20 };
    let paper = null, raf = 0, last = 0;

    function render() {
      // vinden kommer i små kast, så det ikke blir en jevn, mekanisk bølge
      const kast = .75 + .3 * Math.sin(s.tid * 2.6) * Math.sin(s.tid * 1.1 + 2) + .15 * Math.sin(s.tid * 7.1);
      const vind = s.vind * kast;
      if (paper) {
        if (img.clientWidth) paper.draw(img.clientWidth, img.clientHeight, s.fase, vind);
      } else {
        // Enklere utgave der nettleseren ikke støtter effekten (og for papirlappene)
        sticker.style.transformOrigin = "50% 0";
        sticker.style.transform =
          `perspective(700px) rotate(var(--rot)) rotateX(${2.5 * vind} * Math.sin(s.fase)}deg) skewX(${.6 * vind} * Math.sin(s.fase * .8 + 1)}deg)`;
      }
    }

    function tick(now) {
      const dt = Math.min((now - last) / 1000, 1 / 20);
      last = now;
      s.tid += dt;
      // vinden tar seg opp ganske fort og løyer litt saktere
      s.vind += (s.target - s.vind) * (1 - Math.exp(-(s.target ? 5 : 3.2) * dt));
      s.fase += dt * 17 * VIND.fart * (.55 + .45 * s.vind);
      const still = !s.target && s.vind < .004;
      if (still) s.vind = 0;
      render();
      raf = still ? 0 : requestAnimationFrame(tick);
    }
    function blow(on) {
      s.target = on && !calm.matches ? 1 : 0;
      if (!raf && (s.target || s.vind)) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }

    sticker.addEventListener("pointerenter", () => blow(true));
    sticker.addEventListener("pointerleave", () => blow(false));
    sticker.addEventListener("pointercancel", () => blow(false));

    // Samme effekt når man blar med tastaturet
    const link = sticker.closest("a");
    link.addEventListener("focus", () => link.matches(":focus-visible") && blow(true));
    link.addEventListener("blur", () => blow(false));

    async function start() {
      // Det løse papiret trenger bildet av det som ligger under. Mangler det, blafrer merket i ett stykke.
      let bak = null;
      if (lapp) {
        try { bak = new Image(); bak.src = lapp.bakgrunn; await bak.decode(); } catch (err) { lapp = null; }
      }
      try { paper = makePaper(img, fester.slice(0, 4), stiv, lapp, bak); } catch (err) { paper = null; }
      if (!paper) return;
      paper.canvas.className = "papir";
      paper.canvas.setAttribute("aria-hidden", "true");
      paper.canvas.style.cssText = `left:-${PAD}px;top:-${PAD}px;width:calc(100% + ${2 * PAD}px);height:calc(100% + ${2 * PAD}px)`;
      paper.canvas.addEventListener("webglcontextlost", () => {
        paper.canvas.remove();
        paper = null;
        sticker.classList.remove("har-papir");
      });
      render();
      sticker.append(paper.canvas);
      sticker.classList.add("har-papir");
      new ResizeObserver(render).observe(img);
    }
    if (img) img.complete && img.naturalWidth ? start() : img.addEventListener("load", start, { once: true });
  };
})();
