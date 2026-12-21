/*
  Vind i fotoet på Om meg.
  Samme blafring som klistremerkene på forsiden: når musen er over fotoet, blafrer
  papiret med små, kjappe bevegelser, som i lett vind. Fotoet er sydd fast, så kantene
  med stingene ligger stille, og papiret rundt åpningen i midten rører seg mest.
  Ordene inni åpningen står på arket under og ligger stille
  (img/om-meg-hull.png, hvitt = utklippet).

  Vil du justere? Endre tallene her:
*/
const VIND_FOTO = {
  styrke: 1,   // hvor mye fotoet beveger seg (0.5 = lite, 2 = mye)
  fart: 1,     // hvor raskt det beveger seg
  lys: 1,      // hvor tydelig lys og skygge er i papiret
};

(function () {
  const foto = document.querySelector(".foto");
  const img = foto && foto.querySelector("img:not(.traad)");
  if (!img) return;
  const rolig = matchMedia("(prefers-reduced-motion: reduce)");
  const RAMME = [404, 172, 1480, 1748];   // fotoets kanter i om-meg-foto.webp (1840 × 2060)

  const VERT = `#version 300 es
  in vec2 pos; out vec2 v;
  void main() { v = vec2(pos.x, -pos.y) * .5 + .5; gl_Position = vec4(pos, 0., 1.); }`;

  // Samme blafring som klistremerkene på forsiden (js/papir.js)
  const FRAG = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 outColor;
  uniform sampler2D tex, hullTex;
  uniform vec2 size;     // bildets størrelse på skjermen
  uniform float fase, vind, styrke, lys;
  const vec4 R = vec4(404. / 1840., 172. / 2060., 1480. / 1840., 1748. / 2060.);

  float hull(vec2 uv) { return smoothstep(.75, .95, texture(hullTex, uv).r); }
  // Ordene: den blå skriften inni åpningen. Alt annet (også skyggen fotoet kaster ned i åpningen)
  // hører til fotopapiret og følger med det.
  float ordDel(vec4 c, vec2 uv) {
    float bla = (c.b - max(c.r, c.g)) / max(c.a, .01);
    return smoothstep(.12, .3, bla) * smoothstep(.3, .6, texture(hullTex, uv).r);
  }

  // Hvor løst papiret er: 0 langs de sydde kantene, mest rundt åpningen i midten
  float lost(vec2 uv) {
    vec2 inn = min(uv - R.xy, R.zw - uv) / (R.zw - R.xy);
    float ramme = smoothstep(.04, .38, min(inn.x, inn.y));
    float naer = smoothstep(.02, .45, texture(hullTex, uv, 5.).r);
    return ramme * (.4 + .6 * naer);
  }
  // Hvor høyt papiret løfter seg. Den løse delen rister nesten samlet og fort, som i lett vind.
  float bolge(vec2 x) {
    vec2 p = x / size;
    float a = sin(fase + 1.7 * p.x + 1.2 * p.y);
    float b = sin(1.71 * fase - 2.3 * p.x + 1.9 * p.y + 1.3);
    float c = sin(2.63 * fase + 3.1 * p.x - 1.1 * p.y + 4.);
    return vind * styrke * 5.5 * lost(p) * (.35 + .5 * a + .35 * b + .2 * c);
  }
  // Hvor fotopapiret er (ikke åpningen), etter at det har flyttet seg
  float papir(vec2 x) {
    vec2 p = (x + bolge(x) * vec2(.20, .58)) / size;
    return texture(tex, p, 1.).a * (1. - hull(p));
  }

  void main() {
    vec2 x = v * size;
    float z = bolge(x);
    vec2 e = vec2(1.5, 0.);
    vec2 s = vec2(bolge(x + e.xy) - bolge(x - e.xy), bolge(x + e.yx) - bolge(x - e.yx)) / 3.;
    vec2 q = (x + z * vec2(.20, .58)) / size;
    vec4 c = texture(tex, q, -.5);
    c *= 1. - ordDel(c, q);

    // Lys fra øverst til venstre: bølgene får en lys og en litt mørkere side
    // (bare på selve papiret, ikke på den svake skyggen rundt kanten, så den ikke lyser opp som en lys rand)
    float l = dot(s, vec2(.75, .66)) * .7 * lys * smoothstep(.6, .95, c.a);
    c.rgb *= 1. + max(l, -.4) * step(l, 0.) * .8;
    c.rgb += (c.a - c.rgb) * clamp(l, 0., .4) * .9;

    // Ordene ligger stille på arket under. Kanten av åpningen kaster skygge ned på dem,
    // som flytter seg ut når papiret løftes og trekker seg inn når det synker.
    vec4 ord = texture(tex, v, -.5);
    ord *= ordDel(ord, v);
    // Når papiret løftes, faller skyggen lenger unna og blir større og mykere. Ligger det nede, er det bare
    // fotoets egen skygge (som følger med papiret).
    float loft = max(z, 0.);
    vec2 flytt = vec2(.8, 1.6) * loft;
    float uskarp = 1. + 1.4 * loft;
    float sh = 0.;
    for (int i = 0; i < 16; i++) {
      float k = sqrt((float(i) + .5) / 16.), a = float(i) * 2.39996;
      // skyggen strekker seg fra rett under kanten og ut, så det ikke blir mellomrom mellom ark og skygge
      float t = fract(float(i) * .618 + .3);
      sh += papir(x - flytt * t + uskarp * k * vec2(cos(a), sin(a)));
    }
    sh = sh / 16. * .32 * smoothstep(0., 2.5, loft) * smoothstep(0., .1, texture(hullTex, v, 3.).r);
    vec4 under = vec4(0., 0., 0., sh) + ord * (1. - sh);
    outColor = c + under * (1. - c.a);
  }`;

  const last = (src) => new Promise((ok, feil) => { const b = new Image(); b.onload = () => ok(b); b.onerror = feil; b.src = src; });

  function lagLerret(hullBilde) {
    const lerret = document.createElement("canvas");
    const gl = lerret.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [type, kode] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, kode);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("Fotovind:", gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    [img, hullBilde].forEach((b, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
    const u = (n) => gl.getUniformLocation(prog, n);
    gl.uniform1i(u("tex"), 0);
    gl.uniform1i(u("hullTex"), 1);
    return { gl, lerret, U: { size: u("size"), fase: u("fase"), vind: u("vind"), styrke: u("styrke"), lys: u("lys") } };
  }

  async function start() {
    if (!img.complete || !img.naturalWidth) await new Promise((ok) => img.addEventListener("load", ok, { once: true }));
    const l = lagLerret(await last("img/om-meg-hull.png"));
    if (!l) return;
    const { gl, lerret, U } = l;
    lerret.className = "foto-vind";
    lerret.setAttribute("aria-hidden", "true");
    img.after(lerret);

    const s = { vind: 0, maal: 0, fase: Math.random() * 6, tid: Math.random() * 20 };
    let raf = 0, sist = 0;
    function tegn() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(img.clientWidth * dpr), ch = Math.round(img.clientHeight * dpr);
      if (!cw) return;
      if (lerret.width !== cw || lerret.height !== ch) { lerret.width = cw; lerret.height = ch; }
      gl.viewport(0, 0, cw, ch);
      // vinden kommer og går litt, så det ikke blir en jevn, mekanisk bevegelse
      const kast = .75 + .3 * Math.sin(s.tid * 2.6) * Math.sin(s.tid * 1.1 + 2) + .15 * Math.sin(s.tid * 7.1);
      gl.uniform2f(U.size, img.clientWidth, img.clientHeight);
      gl.uniform1f(U.fase, s.fase);
      gl.uniform1f(U.vind, s.vind * kast);
      gl.uniform1f(U.styrke, VIND_FOTO.styrke);
      gl.uniform1f(U.lys, VIND_FOTO.lys);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function tikk(naa) {
      const dt = Math.min((naa - sist) / 1000, 1 / 20);
      sist = naa;
      s.tid += dt;
      s.vind += (s.maal - s.vind) * (1 - Math.exp(-(s.maal ? 5 : 3.2) * dt));
      s.fase += dt * 10 * VIND_FOTO.fart * (.55 + .45 * s.vind);
      const ro = !s.maal && s.vind < .004;
      if (ro) s.vind = 0;
      tegn();
      foto.classList.toggle("foto-blaaser", !ro);
      raf = ro ? 0 : requestAnimationFrame(tikk);
    }
    function blaas(paa) {
      s.maal = paa && !rolig.matches ? 1 : 0;
      if (!raf && (s.maal || s.vind)) { sist = performance.now(); raf = requestAnimationFrame(tikk); }
    }
    lerret.addEventListener("webglcontextlost", () => { lerret.remove(); foto.classList.remove("foto-blaaser"); });

    // Vind når musen er over fotoet
    document.addEventListener("pointermove", (e) => {
      const r = img.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * 1840, y = (e.clientY - r.top) / r.height * 2060;
      blaas(x > RAMME[0] && x < RAMME[2] && y > RAMME[1] && y < RAMME[3]);
    });
    for (const h of ["pointerleave", "pointercancel"]) document.documentElement.addEventListener(h, () => blaas(false));
  }
  start().catch(() => {});
})();
