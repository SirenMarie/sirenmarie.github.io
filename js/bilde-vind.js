/*
  Vind i de store bildene: barnet på forsiden og fotoet på Om meg.
  Når musen er over bildet, blafrer papiret som om det blåser.

  Forsiden: barnet er klippet ut og limt på arket, festet midt på magen.
  Hatten, armene og beina løfter seg. Teksten rundt ligger stille.
  Hvilken del som er barnet, står i img/meg-maske.png (hvitt = barnet).

  Om meg: fotoet er sydd fast langs kantene, så det buler seg mellom stingene,
  og kanten rundt det utklippede barnet blafrer litt. Ordene inni utklippet
  står på arket under og ligger stille (img/om-meg-hull.png, hvitt = utklippet).

  Vil du justere? Endre tallene her:
*/
const VIND_BILDE = {
  styrke: 1,     // hvor mye bildet beveger seg (0.5 = lite, 2 = mye)
  fart: 1,       // hvor raskt det blafrer
  lys: 1,        // hvor tydelig lys og skygge er i papiret
};

(function () {
  const rolig = matchMedia("(prefers-reduced-motion: reduce)");

  const VERT = `#version 300 es
  in vec2 pos; out vec2 v;
  void main() { v = vec2(pos.x, -pos.y) * .5 + .5; gl_Position = vec4(pos, 0., 1.); }`;

  const FRAG = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 outColor;
  uniform sampler2D tex;
  uniform sampler2D maske;
  uniform vec2 size;      // bildets størrelse på skjermen
  uniform float fase, vind, lys, styrke;
  uniform int modus;      // 0 = utklipp festet i ett punkt, 1 = sydd fast langs kantene
  uniform vec2 fest;      // festepunktet (0–1) for utklippet
  uniform vec4 ramme;     // kantene på det sydde fotoet (0–1): venstre, topp, høyre, bunn
  uniform vec3 bakfarge;  // fargen på arket bak barnet

  float lost(vec2 uv) {
    if (modus == 0) {
      // litt utover omrisset også, så kanten av barnet ikke blir klippet når det løfter seg
      float m = smoothstep(.04, .5, texture(maske, uv, 2.5).r);
      vec2 d = (uv - fest) * vec2(1., size.y / size.x);
      return m * smoothstep(.06, .42, length(d));
    }
    float a = size.y / size.x;
    float d = min(min(uv.x - ramme.x, ramme.z - uv.x), min((uv.y - ramme.y) * a, (ramme.w - uv.y) * a));
    return smoothstep(.0, .2, d);
  }
  float bolge(vec2 x) {
    vec2 p = x / size;
    float a = sin(fase + 1.7 * p.x + 1.2 * p.y);
    float b = sin(1.71 * fase - 2.3 * p.x + 1.9 * p.y + 1.3);
    float c = sin(2.63 * fase + 3.1 * p.x - 1.1 * p.y + 4.);
    return vind * styrke * size.x * lost(p) * (.35 + .5 * a + .35 * b + .2 * c);
  }
  // Forsiden: hvor barnet er. Om meg: hvor utklippet med ordene er. Med myk kant.
  float barn(vec2 uv) { return smoothstep(.3, .7, texture(maske, uv).r); }

  void main() {
    vec2 x = v * size;
    vec2 uv = x / size;
    float z = bolge(x);
    vec2 e = vec2(1.5, 0.);
    vec2 s = vec2(bolge(x + e.xy) - bolge(x - e.xy), bolge(x + e.yx) - bolge(x - e.yx)) / 3.;
    vec2 q = (x + z * vec2(.20, .58)) / size;
    vec4 c = texture(tex, q, -.5);
    // lys fra øverst til venstre: bølgene får en lys og en litt mørkere side
    float l = dot(s, vec2(.75, .66)) * .7 * lys;
    if (modus == 0) {
      // Barnet ligger oppå arket som et eget papir. Teksten og arket rundt står stille,
      // og der barnet har løftet seg bort, skimter det tomme arket frem.
      l *= barn(q);
      c.rgb *= 1. + max(l, -.4) * step(l, 0.) * .8;
      c.rgb += (c.a - c.rgb) * clamp(l, 0., .4) * .9;
      vec4 ark = mix(texture(tex, uv, -.5), vec4(bakfarge, 1.), barn(uv));
      outColor = mix(ark, c, barn(q));
    } else {
      // Fotoet blafrer, men ordene inni utklippet står på arket under og ligger stille
      c *= 1. - barn(q);
      c.rgb *= 1. + max(l, -.4) * step(l, 0.) * .8;
      c.rgb += (c.a - c.rgb) * clamp(l, 0., .4) * .9;
      vec4 ord = texture(tex, uv, -.5) * barn(uv);
      outColor = c + ord * (1. - c.a);
    }
  }`;

  function lagLerret(bilde, maske) {
    const lerret = document.createElement("canvas");
    const gl = lerret.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [type, kode] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, kode);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("Bildevind:", gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const last = (b, plass) => {
      gl.activeTexture(gl.TEXTURE0 + plass);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    last(bilde, 0);
    if (maske) last(maske, 1);
    const u = (n) => gl.getUniformLocation(prog, n);
    gl.uniform1i(u("tex"), 0);
    gl.uniform1i(u("maske"), 1);
    return { gl, u, lerret };
  }

  const lastBilde = (src) => new Promise((ok, feil) => { const b = new Image(); b.onload = () => ok(b); b.onerror = feil; b.src = src; });

  // img: bildet som skal blåse. valg: modus, fest, ramme, styrke, maske, treff(x, y) = om musen er over bildet
  async function blaasendeBilde(img, valg) {
    if (!img.complete || !img.naturalWidth) await new Promise((ok) => img.addEventListener("load", ok, { once: true }));
    const maske = valg.maske ? await lastBilde(valg.maske) : null;
    const l = lagLerret(img, maske);
    if (!l) return;
    const { gl, u, lerret } = l;
    const U = { size: u("size"), fase: u("fase"), vind: u("vind"), lys: u("lys"), styrke: u("styrke") };
    gl.uniform1i(u("modus"), valg.modus);
    gl.uniform2f(u("fest"), ...(valg.fest || [.5, .5]));
    gl.uniform4f(u("ramme"), ...(valg.ramme || [0, 0, 1, 1]));
    gl.uniform3f(u("bakfarge"), 206 / 255, 245 / 255, 241 / 255);
    lerret.className = "bilde-vind";
    lerret.setAttribute("aria-hidden", "true");
    img.after(lerret);
    const holder = img.parentElement;

    const s = { vind: 0, maal: 0, fase: Math.random() * 6, tid: Math.random() * 20 };
    let raf = 0, sist = 0;
    function tegn() {
      const w = img.clientWidth, h = img.clientHeight;
      if (!w) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (lerret.width !== cw || lerret.height !== ch) { lerret.width = cw; lerret.height = ch; }
      gl.viewport(0, 0, cw, ch);
      // vinden kommer i små kast, så det ikke blir en jevn, mekanisk bølge
      const kast = .75 + .3 * Math.sin(s.tid * 2.6) * Math.sin(s.tid * 1.1 + 2) + .15 * Math.sin(s.tid * 7.1);
      gl.uniform2f(U.size, w, h);
      gl.uniform1f(U.fase, s.fase);
      gl.uniform1f(U.vind, s.vind * kast);
      gl.uniform1f(U.lys, VIND_BILDE.lys);
      gl.uniform1f(U.styrke, valg.styrke * VIND_BILDE.styrke);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function tikk(naa) {
      const dt = Math.min((naa - sist) / 1000, 1 / 20);
      sist = naa;
      s.tid += dt;
      s.vind += (s.maal - s.vind) * (1 - Math.exp(-(s.maal ? 4 : 2.6) * dt));
      s.fase += dt * 13 * VIND_BILDE.fart * (.55 + .45 * s.vind);
      const ro = !s.maal && s.vind < .004;
      if (ro) s.vind = 0;
      tegn();
      holder.classList.toggle("bilde-blaaser", !ro);
      raf = ro ? 0 : requestAnimationFrame(tikk);
    }
    function blaas(paa) {
      s.maal = paa && !rolig.matches ? 1 : 0;
      if (!raf && (s.maal || s.vind)) { sist = performance.now(); raf = requestAnimationFrame(tikk); }
    }
    lerret.addEventListener("webglcontextlost", () => { lerret.remove(); holder.classList.remove("bilde-blaaser"); });

    document.addEventListener("pointermove", (e) => {
      const r = img.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      blaas(x >= 0 && y >= 0 && x <= 1 && y <= 1 && valg.treff(x, y));
    });
    for (const h of ["pointerleave", "pointercancel"]) document.documentElement.addEventListener(h, () => blaas(false));
  }

  // Forsiden: barnet
  const meg = document.querySelector(".portrait > img");
  if (meg) {
    // vind bare når musen er over barnet, ikke over teksten rundt
    let kart = null;
    lastBilde("img/meg-maske.png").then((m) => {
      const c = document.createElement("canvas");
      c.width = m.width; c.height = m.height;
      const x = c.getContext("2d");
      x.drawImage(m, 0, 0);
      kart = { d: x.getImageData(0, 0, m.width, m.height).data, w: m.width, h: m.height };
    }).catch(() => {});
    blaasendeBilde(meg, {
      modus: 0, fest: [.5, .42], styrke: .03, maske: "img/meg-maske.png",
      treff: (x, y) => !kart || kart.d[(Math.floor(y * (kart.h - 1)) * kart.w + Math.floor(x * (kart.w - 1))) * 4] > 60,
    }).catch(() => {});
  }

  // Om meg: fotoet
  const foto = document.querySelector(".foto > img:not(.traad)");
  if (foto) {
    const ramme = [404 / 1840, 172 / 2060, 1480 / 1840, 1748 / 2060];   // der fotoet er sydd fast
    blaasendeBilde(foto, {
      modus: 1, ramme, styrke: .022, maske: "img/om-meg-hull.png",
      treff: (x, y) => x > ramme[0] && x < ramme[2] && y > ramme[1] && y < ramme[3],
    }).catch(() => {});
  }
})();
