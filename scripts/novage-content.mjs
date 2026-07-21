import fs from 'node:fs';
import path from 'node:path';

const CMS = 'mirror/storage.googleapis.com/activetheory-v6.appspot.com/cms';
const APP = 'mirror/activetheory.net/assets/js/app.1780406240914.js';

// ---- NOVAGE content — exact copy from brief, two tiers kept separate -------
const CARDS = [
  // Komplett AI-byrå — agenter och system först, inga priser.
  { tag: 'AI-agenter', name: 'AI-agenter', client: 'Kärnan',
    desc: 'AI-agenter byggda för er verksamhet: kundservice, offerter, bokningar, leadkvalificering och administration. Agenterna gör jobbet — ni följer resultatet.' },
  { tag: 'AI-agenter', name: 'AI-system', client: 'Helhetsansvar',
    desc: 'Kompletta AI-system som sköter hela flöden: fakturor, order, rapportering och uppföljning. Vi bygger, driftar och förvaltar — end-to-end.' },
  { tag: 'Automatisering', name: 'Automation', client: 'Integrationer',
    desc: 'Vi kopplar ihop CRM, mejl, kalender och ekonomi så arbetet flyter utan handpåläggning. Er verksamhet på autopilot.' },
  { tag: 'Infrastruktur', name: 'Egen AI-drift i EU', client: 'Suverän drift',
    desc: 'Öppna modeller på egna GPU-servrar i Europa. Er data lämnar aldrig EU — full kontroll, inget beroende av amerikanska moln.' },
  { tag: 'Automatisering', name: 'Utveckling', client: 'På beställning',
    desc: 'Finns det inte? Vi bygger det: interna verktyg, dashboards och AI-drivna arbetsflöden — allt på vår egen AI-plattform.' },
  { tag: 'AI-assistenter', name: 'AI-assistent', client: 'Dygnet runt',
    desc: 'En smart chatt som svarar kunder dygnet runt och fångar bokningar medan ni sover. Alltid uppdaterad, alltid på.' },
  { tag: 'Webb & tillväxt', name: 'Omdömen', client: 'Tillväxt',
    desc: 'Fler äkta Google-recensioner från era riktiga kunder — automatiskt, plus hjälp att svara rätt. Ert rykte växer medan ni jobbar.' },
  { tag: 'Webb & tillväxt', name: 'Hemsidor', client: 'Webb',
    desc: 'Modern, blixtsnabb sajt som gör att kunder hittar er på Google. Ni ser en färdig förhandsvisning innan ni bestämmer er.' },
];

// ---- projects --------------------------------------------------------------
const pf = fs.readdirSync(CMS).find((x) => x.startsWith('projects'));
const projects = JSON.parse(fs.readFileSync(path.join(CMS, pf), 'utf8'));
const kept = projects.slice(0, CARDS.length);
kept.forEach((p, i) => {
  const e = CARDS[i];
  p.name = e.name;
  p.description = e.desc;
  p.clientName = e.client;
  p.tags = e.tag;
  p.slug = 'novage-' + i;
  p.completionDate = '2026-01-01T12:00:00.000Z';
  delete p.projectURL;
});
fs.writeFileSync(path.join(CMS, pf), JSON.stringify(kept));
console.log(`projects: ${projects.length} -> ${kept.length} NOVAGE cards`);

// ---- metadata --------------------------------------------------------------
const mf = fs.readdirSync(CMS).find((x) => x.startsWith('metadata'));
const meta = JSON.parse(fs.readFileSync(path.join(CMS, mf), 'utf8'));
meta.title = 'NOVAGE AI — AI-Powered. Future-Ready.';
meta.description =
  'NOVAGE AI är ett svenskt AI-bolag från Göteborg som bygger AI-system som gör riktigt arbete åt företag — hemsidor, AI-assistenter, AI-agenter och automatisering, drivet av egen AI-infrastruktur i Europa. Smarter systems. Stronger results.';
fs.writeFileSync(path.join(CMS, mf), JSON.stringify(meta));
console.log('metadata -> NOVAGE');

// ---- contact ---------------------------------------------------------------
const cf = fs.readdirSync(CMS).find((x) => x.startsWith('contact'));
const contact = JSON.parse(fs.readFileSync(path.join(CMS, cf), 'utf8'));
const NEW_LINKS = [
  { title: 'Email', url: 'mailto:jonas@novageai.se' },
  { title: 'Telefon', url: 'tel:+46700000000' },
  { title: 'Göteborg, Sverige', url: '#' },
  { title: 'LinkedIn', url: '#' },
  { title: 'Instagram', url: '#' },
  { title: 'Integritetspolicy', url: '#' },
];
if (Array.isArray(contact.links)) {
  contact.links.forEach((l, i) => {
    if (NEW_LINKS[i]) { l.title = NEW_LINKS[i].title; l.url = NEW_LINKS[i].url; }
  });
}
fs.writeFileSync(path.join(CMS, cf), JSON.stringify(contact));
console.log('contact -> NOVAGE');

// ---- bundle string swaps ---------------------------------------------------
let app = fs.readFileSync(APP, 'utf8');
const swaps = [
  ['NILEON — Session', 'NOVAGE — Session'],
  ['HELLO@NILEON.AI', 'JONAS@NOVAGE.AI'],
  ['KONTAKTA OSS', 'BOKA ETT SAMTAL'],
  ['"STHLM"', '"SVERIGE"'],
  ['Nileon', 'NOVAGE'],
  ['nileon', 'novage'],
];
for (const [a, b] of swaps) {
  const n = app.split(a).length - 1;
  app = app.replaceAll(a, b);
  console.log(`bundle: "${a}" -> "${b}" (${n}x)`);
}
fs.writeFileSync(APP, app);
console.log('bundle written');
