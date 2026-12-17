/* Felles for alle sider: ikoner nederst og navnet i avisbokstaver */

const CONTACT = {
  email: "siren.marie.aue@gmail.com",
  linkedin: "https://www.linkedin.com/in/siren-marie-fredheim-auestad-75a146128/",
};

(function () {
  // SVG-filter som gir strekene et håndtegnet "skjelv"
  const defs = document.createElement("div");
  defs.innerHTML = `
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <filter id="wobble">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3"/>
        <feDisplacementMap in="SourceGraphic" scale="3"/>
      </filter>
    </svg>`;
  document.body.prepend(defs.firstElementChild);

  // Mail og LinkedIn
  const icons = document.createElement("nav");
  icons.className = "side-icons";
  icons.setAttribute("aria-label", "Kontakt");
  icons.innerHTML = `
    <a href="mailto:${CONTACT.email}" title="Send meg en mail" aria-label="Send meg en mail">
      <img src="img/ikon-mail-3.webp" alt="">
    </a>
    <a href="${CONTACT.linkedin}" target="_blank" rel="noopener" title="LinkedIn" aria-label="LinkedIn">
      <img src="img/ikon-linkedin.webp" alt="">
    </a>`;
  const page = document.body.dataset.page;
  // Ikonene står nederst på forsiden og Om meg
  if (page !== "project") document.querySelector("main").append(icons);

  // Navnet i avisbokstaver
  const ransomEl = document.querySelector("[data-ransom]");
  if (ransomEl && ransomEl.dataset.image) {
    ransomEl.innerHTML = `<img src="${ransomEl.dataset.image}" width="2000" height="667" alt="${ransomEl.dataset.ransom}">`;
  } else if (ransomEl) {
    const styles = [
      { bg: "#f1e7cf", fg: "#141414", font: "'Abril Fatface', serif" },
      { bg: "#c8202a", fg: "#ffffff", font: "'Alfa Slab One', serif" },
      { bg: "#1f4e8c", fg: "#ffffff", font: "'Archivo Black', sans-serif" },
      { bg: "#efe6d2", fg: "#1a1a1a", font: "'Bowlby One', sans-serif" },
      { bg: "#f2c230", fg: "#111111", font: "'Archivo Black', sans-serif" },
      { bg: "#ece1c8", fg: "#c8202a", font: "'Alfa Slab One', serif" },
      { bg: "#e9556b", fg: "#f6f0e2", font: "'Abril Fatface', serif" },
      { bg: "#f3ead6", fg: "#13744a", font: "'Bowlby One', sans-serif" },
      { bg: "#f5efe3", fg: "#1f4e8c", font: "'Abril Fatface', serif" },
    ];
    const words = ransomEl.dataset.ransom.split(" ");
    let i = 0;
    ransomEl.innerHTML = words
      .map((w) => {
        const letters = [...w].map((ch) => {
          const s = styles[(i * 5 + 3) % styles.length];
          const rot = (((i * 37) % 11) - 5) * 0.9;
          const shift = (((i * 13) % 7) - 3) * 2;
          i++;
          return `<span class="l" style="--r:${rot}deg;background:${s.bg};color:${s.fg};font-family:${s.font};transform:rotate(${rot}deg) translateY(${shift}px)">${ch}</span>`;
        });
        return `<span class="word">${letters.join("")}</span>`;
      })
      .join("");
    ransomEl.setAttribute("aria-label", ransomEl.dataset.ransom);
  }

  // Elementer som glir inn når man scroller
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))),
    { threshold: 0.15 }
  );
  window.observeReveal = (el) => io.observe(el);
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
})();

/* Lager en "revet papir"-kant som clip-path */
function tornClip(seed, jag = 2.2) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const pts = [];
  const steps = 18;
  for (let k = 0; k <= steps; k++) pts.push(`${(k / steps) * 100}% ${rnd() * jag}%`);
  for (let k = 0; k <= steps / 3; k++) pts.push(`${100 - rnd() * jag}% ${(k / (steps / 3)) * 100}%`);
  for (let k = steps; k >= 0; k--) pts.push(`${(k / steps) * 100}% ${100 - rnd() * jag * 1.4}%`);
  for (let k = steps / 3; k >= 0; k--) pts.push(`${rnd() * jag}% ${(k / (steps / 3)) * 100}%`);
  return `polygon(${pts.join(",")})`;
}
