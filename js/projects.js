/*
  ============================================================
  PROSJEKTENE DINE
  ============================================================
  Her legger du inn prosjektene. Rekkefølgen her = rekkefølgen på forsiden.

  For hvert prosjekt:
    slug     – kort navn uten mellomrom (brukes i lenken)
    title    – tittelen som vises
    tagline  – undertekst
    sticker  – bilde av klistremerket/ikonet (helst PNG med gjennomsiktig bakgrunn),
               f.eks. "img/prosjekter/lego.png". Sett til null for å vise en
               midlertidig papir-lapp i stedet.
    fester   – der merket sitter fast (teip, binders, stift), så det ligger stille der
               når papiret blafrer. [fra venstre, fra toppen], tall mellom 0 og 1. Maks 4.
    skala    – (valgfritt) gjør merket større eller mindre, 1 = vanlig størrelse
    stiv     – hvor stivt materialet er: 0 = tynt papir (vanlig), 0.65 = papp, 1 = helt stille
    lapp     – (valgfritt) et løst papir oppå merket som skal blafre for seg selv, se Huggies
    colors   – farger på den midlertidige lappen [bakgrunn, tekst]
    slides   – bildene i presentasjonen, i rekkefølge
               (eksporter presentasjonen som JPG/PNG, én fil per slide)
    embed    – ALTERNATIV til slides: lim inn en "embed"-lenke fra Canva,
               Google Slides, Figma eller en PDF, så vises den i stedet.
    film     – (valgfritt) en film som vises under presentasjonen, se Telenor
    lyd      – (valgfritt) lyd som spilles av når man klikker på høyttaleren på en slide, se VVS Fagmann
    credit   – (valgfritt) navn i liten skrift nederst til venstre på hver slide
  ============================================================
*/
const PROJECTS = [
  {
    slug: "trygg-trafikk",
    title: "Trygg Trafikk",
    tagline: "Det var ikke så nøye før",
    sticker: "img/prosjekter/trygg-trafikk.webp",
    fester: [[0.21, 0.17], [0.82, 0.13], [0.19, 0.79]],
    colors: ["#1d3f94", "#ffffff"],
    slides: ["img/prosjekter/trygg-trafikk/01.webp", "img/prosjekter/trygg-trafikk/02.png", "img/prosjekter/trygg-trafikk/03.png", "img/prosjekter/trygg-trafikk/04.png", "img/prosjekter/trygg-trafikk/05.png", "img/prosjekter/trygg-trafikk/06.png", "img/prosjekter/trygg-trafikk/07.webp", "img/prosjekter/trygg-trafikk/08.webp", "img/prosjekter/trygg-trafikk/09.webp", "img/prosjekter/trygg-trafikk/10.webp", "img/prosjekter/trygg-trafikk/11.webp", "img/prosjekter/trygg-trafikk/12.webp"],
    videos: { 11: { src: "img/prosjekter/trygg-trafikk/film.mp4", left: "34.17%", width: "31.67%" } },   // film på slide 11
    credit: "Siren Marie & Oliver",
    embed: null,
  },
  {
    slug: "lego",
    title: "LEGO",
    tagline: "Rebuild your memory",
    sticker: "img/prosjekter/lego.webp",
    fester: [[0.19, 0.19], [0.885, 0.69]],
    colors: ["#e3000b", "#ffd500"],
    slides: ["img/prosjekter/lego/01.png", "img/prosjekter/lego/02.webp", "img/prosjekter/lego/03.png", "img/prosjekter/lego/04.png", "img/prosjekter/lego/05.png", "img/prosjekter/lego/17.png", "img/prosjekter/lego/07.png", "img/prosjekter/lego/08.webp", "img/prosjekter/lego/09.png", "img/prosjekter/lego/10.png", "img/prosjekter/lego/18.webp", "img/prosjekter/lego/19.webp", "img/prosjekter/lego/11.png", "img/prosjekter/lego/12.webp", "img/prosjekter/lego/13.png", "img/prosjekter/lego/14.webp", "img/prosjekter/lego/15.webp", "img/prosjekter/lego/20.webp", "img/prosjekter/lego/21.png", "img/prosjekter/lego/22.png", "img/prosjekter/lego/23.webp", "img/prosjekter/lego/24.webp", "img/prosjekter/lego/25.png", "img/prosjekter/lego/26.webp", "img/prosjekter/lego/27.webp", "img/prosjekter/lego/28.webp", "img/prosjekter/lego/29.png", "img/prosjekter/lego/30.webp", "img/prosjekter/lego/31.webp", "img/prosjekter/lego/32.webp"],
    film: "img/prosjekter/lego/film.mp4",   // film under presentasjonen
    embed: null,
  },
  {
    slug: "felleskjopet",
    title: "Felleskjøpet",
    tagline: "Plantehotellet",
    sticker: "img/prosjekter/felleskjopet.webp",
    fester: [[0.32, 0.40], [0.66, 0.36]],
    colors: ["#f3e04a", "#1f6b2f"],
    slides: ["img/prosjekter/felleskjopet/01.png", "img/prosjekter/felleskjopet/02.png", "img/prosjekter/felleskjopet/03.png", "img/prosjekter/felleskjopet/04.png", "img/prosjekter/felleskjopet/05.png", "img/prosjekter/felleskjopet/06.png", "img/prosjekter/felleskjopet/07.png", "img/prosjekter/felleskjopet/08.webp", "img/prosjekter/felleskjopet/09.webp", "img/prosjekter/felleskjopet/10.webp", "img/prosjekter/felleskjopet/11.webp", "img/prosjekter/felleskjopet/12.png", "img/prosjekter/felleskjopet/13.webp", "img/prosjekter/felleskjopet/14.webp", "img/prosjekter/felleskjopet/15.webp", "img/prosjekter/felleskjopet/16.webp", "img/prosjekter/felleskjopet/17.webp", "img/prosjekter/felleskjopet/18.png", "img/prosjekter/felleskjopet/19.webp", "img/prosjekter/felleskjopet/20.png", "img/prosjekter/felleskjopet/21.webp", "img/prosjekter/felleskjopet/22.webp", "img/prosjekter/felleskjopet/23.png", "img/prosjekter/felleskjopet/24.webp", "img/prosjekter/felleskjopet/25.png", "img/prosjekter/felleskjopet/26.webp"],
    videos: { 22: { src: "img/prosjekter/felleskjopet/film.mp4", left: "34.01%", width: "29.22%", top: "4.07%", height: "92.13%" } },   // film på slide 22
    film: "img/prosjekter/felleskjopet/casefilm.mp4",   // casefilm under presentasjonen
    embed: null,
  },
  {
    slug: "telenor",
    title: "Telenor",
    tagline: "Telenor Aktiv",
    sticker: "img/prosjekter/telenor.webp",
    fester: [[0.16, 0.20], [0.22, 0.55], [0.80, 0.17]],
    colors: ["#f4efe2", "#1b6fd8"],
    slides: ["img/prosjekter/telenor/01.png", "img/prosjekter/telenor/02.webp", "img/prosjekter/telenor/03.png", "img/prosjekter/telenor/04.png", "img/prosjekter/telenor/05.webp", "img/prosjekter/telenor/06.png", "img/prosjekter/telenor/07.webp", "img/prosjekter/telenor/08.png", "img/prosjekter/telenor/09.png", "img/prosjekter/telenor/10.png", "img/prosjekter/telenor/11.png", "img/prosjekter/telenor/12.png", "img/prosjekter/telenor/13.png", "img/prosjekter/telenor/14.webp", "img/prosjekter/telenor/15.webp", "img/prosjekter/telenor/16.webp", "img/prosjekter/telenor/17.png", "img/prosjekter/telenor/18.png", "img/prosjekter/telenor/19.webp", "img/prosjekter/telenor/20.webp", "img/prosjekter/telenor/21.webp", "img/prosjekter/telenor/22.png", "img/prosjekter/telenor/23.webp", "img/prosjekter/telenor/24.webp", "img/prosjekter/telenor/25.webp", "img/prosjekter/telenor/26.png", "img/prosjekter/telenor/27.webp", "img/prosjekter/telenor/28.webp", "img/prosjekter/telenor/29.webp", "img/prosjekter/telenor/30.webp", "img/prosjekter/telenor/31.webp"],
    film: "img/prosjekter/telenor/film.mp4",   // film under presentasjonen
    embed: null,
  },
  {
    slug: "coca-cola",
    title: "Coca-Cola",
    tagline: "Re:Coke",
    sticker: "img/prosjekter/coca-cola.webp",
    fester: [[0.14, 0.25], [0.85, 0.80]],
    colors: ["#e41b23", "#ffffff"],
    slides: ["img/prosjekter/coca-cola/01.png", "img/prosjekter/coca-cola/02.png", "img/prosjekter/coca-cola/03.png", "img/prosjekter/coca-cola/04.webp", "img/prosjekter/coca-cola/05.png", "img/prosjekter/coca-cola/06.png", "img/prosjekter/coca-cola/07.png", "img/prosjekter/coca-cola/08.png", "img/prosjekter/coca-cola/09.png", "img/prosjekter/coca-cola/10.png", "img/prosjekter/coca-cola/11.png", "img/prosjekter/coca-cola/12.webp", "img/prosjekter/coca-cola/13.webp", "img/prosjekter/coca-cola/14.webp", "img/prosjekter/coca-cola/15.png", "img/prosjekter/coca-cola/16.png", "img/prosjekter/coca-cola/17.webp", "img/prosjekter/coca-cola/18.webp", "img/prosjekter/coca-cola/19.webp", "img/prosjekter/coca-cola/20.webp", "img/prosjekter/coca-cola/21.webp", "img/prosjekter/coca-cola/22.webp", "img/prosjekter/coca-cola/23.webp", "img/prosjekter/coca-cola/24.webp", "img/prosjekter/coca-cola/25.webp", "img/prosjekter/coca-cola/26.webp", "img/prosjekter/coca-cola/27.webp", "img/prosjekter/coca-cola/28.webp", "img/prosjekter/coca-cola/29.webp"],
    film: "img/prosjekter/coca-cola/film.mp4",   // film under presentasjonen
    embed: null,
  },
  {
    slug: "helly-hansen",
    title: "Helly Hansen",
    tagline: "The Arrival Survival Kit",
    sticker: "img/prosjekter/helly-hansen.webp",
    fester: [[0.51, 0.14]],
    colors: ["#b92d2b", "#ffffff"],
    slides: ["img/prosjekter/helly-hansen/01.png", "img/prosjekter/helly-hansen/02.png", "img/prosjekter/helly-hansen/03.png", "img/prosjekter/helly-hansen/04.png", "img/prosjekter/helly-hansen/05.png", "img/prosjekter/helly-hansen/06.png", "img/prosjekter/helly-hansen/07.webp", "img/prosjekter/helly-hansen/08-ny.webp", "img/prosjekter/helly-hansen/09.webp", "img/prosjekter/helly-hansen/10.webp", "img/prosjekter/helly-hansen/11.webp"],
    embed: null,
  },
  {
    slug: "huggies",
    title: "Huggies",
    tagline: "Moving Baby Box",
    sticker: "img/prosjekter/huggies.webp",
    fester: [[0.37, 0.10], [0.53, 0.07], [0.75, 0.885]],
    stiv: 0.65,   // papp: blafrer mindre og stivere enn papir
    // polaroidbildet er et løst papir oppå pappen, teipet nede til høyre
    lapp: {
      hjorner: [[0.1855, 0.410], [0.7625, 0.410], [0.7936, 0.8945], [0.2233, 0.959]],   // oppe v., oppe h., nede h., nede v.
      teip: [0.752, 0.884],
      bakgrunn: "img/prosjekter/huggies-bakgrunn.webp",   // pappen uten polaroidbildet, skimter frem når det løfter seg
      tone: [0.91, 0.94, 0.96],   // bakgrunnen er litt lysere enn klistremerket; dette jevner det ut
    },
    colors: ["#c4161c", "#ffffff"],
    slides: ["img/prosjekter/huggies/01.png", "img/prosjekter/huggies/02.webp", "img/prosjekter/huggies/03.png", "img/prosjekter/huggies/04.png", "img/prosjekter/huggies/05.png", "img/prosjekter/huggies/06.png", "img/prosjekter/huggies/07.png", "img/prosjekter/huggies/08.png", "img/prosjekter/huggies/09.webp", "img/prosjekter/huggies/10.webp", "img/prosjekter/huggies/11.webp", "img/prosjekter/huggies/12.png", "img/prosjekter/huggies/13.webp", "img/prosjekter/huggies/14.webp"],
    embed: null,
  },
  {
    slug: "trangia",
    title: "Trangia",
    tagline: "Endaengangsgrillen",
    sticker: "img/prosjekter/trangia.webp",
    fester: [[0.77, 0.25]],
    skala: 1.11,   // bildet har mer luft rundt seg enn de andre
    colors: ["#8f8f8f", "#ffffff"],
    slides: ["img/prosjekter/trangia/01.png", "img/prosjekter/trangia/02.png", "img/prosjekter/trangia/03.png", "img/prosjekter/trangia/04.png", "img/prosjekter/trangia/05.png", "img/prosjekter/trangia/06.webp", "img/prosjekter/trangia/07.webp", "img/prosjekter/trangia/08.webp", "img/prosjekter/trangia/09.webp", "img/prosjekter/trangia/10.webp", "img/prosjekter/trangia/11.webp", "img/prosjekter/trangia/12.webp", "img/prosjekter/trangia/13.webp"],
    embed: null,
  },
  {
    slug: "vvs-fagmann",
    title: "VVS Fagmann",
    tagline: "Rørleggeren din",
    sticker: "img/prosjekter/vvs-fagmann.webp",
    fester: [[0.24, 0.14], [0.73, 0.88]],   // de to teipbitene
    skala: 0.78,   // merket er kvadratisk, de andre er avlange
    colors: ["#1d3d51", "#ffffff"],
    slides: ["img/prosjekter/vvs-fagmann/01-creds.png", "img/prosjekter/vvs-fagmann/02-creds.png", "img/prosjekter/vvs-fagmann/03.png", "img/prosjekter/vvs-fagmann/04.png", "img/prosjekter/vvs-fagmann/05.png", "img/prosjekter/vvs-fagmann/06.png", "img/prosjekter/vvs-fagmann/07.png"],
    // radiospottene: klikk på høyttaleren midt på slide 5, 6 og 7
    lyd: {
      5: "img/prosjekter/vvs-fagmann/radio-1.mp3",   // Erik
      6: "img/prosjekter/vvs-fagmann/radio-2.mp3",   // Malin
      7: "img/prosjekter/vvs-fagmann/radio-3.mp3",   // Thomas
    },
    embed: null,
  },
  {
    slug: "side-hustles",
    title: "Side hustles",
    tagline: "Smalltalk-seminar og Refleksfest",
    sticker: "img/prosjekter/side-hustles.webp",
    fester: [[0.335, 0.2]],   // bindersen
    colors: ["#f2efe8", "#e04e3c"],
    slides: ["img/prosjekter/side-hustles/v2/01.webp", "img/prosjekter/side-hustles/v2/02.webp", "img/prosjekter/side-hustles/v2/03.png", "img/prosjekter/side-hustles/v2/04.png", "img/prosjekter/side-hustles/v2/05.webp", "img/prosjekter/side-hustles/v2/06.png", "img/prosjekter/side-hustles/v2/07.webp", "img/prosjekter/side-hustles/v2/08.webp", "img/prosjekter/side-hustles/v2/09.png", "img/prosjekter/side-hustles/v2/10.webp", "img/prosjekter/side-hustles/v2/11.webp", "img/prosjekter/side-hustles/v2/12.png", "img/prosjekter/side-hustles/v2/13.png", "img/prosjekter/side-hustles/v2/14.png", "img/prosjekter/side-hustles/v2/15.webp", "img/prosjekter/side-hustles/v2/16.png", "img/prosjekter/side-hustles/v2/17.webp", "img/prosjekter/side-hustles/v2/18.webp"],
    embed: null,
  },
];
