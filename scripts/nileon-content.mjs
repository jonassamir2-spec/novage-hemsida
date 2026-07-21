import fs from 'node:fs';
import path from 'node:path';

const CMS = 'mirror/storage.googleapis.com/activetheory-v6.appspot.com/cms';

// ---- Nileon service cards — grounded ONLY in the provided text -------------
const POOL = [
  { tag: 'AI Agents', name: 'AI-agenter', client: 'B2B',
    desc: 'Vi bygger skräddarsydda AI-agenter som automatiserar arbetsflöden — kundtjänst, lead-hantering, research, rapportering och interna dashboards. Målet är att ta bort repetitivt arbete så teamet kan fokusera på det som faktiskt kräver människor.' },
  { tag: 'AI Agents', name: 'Automation', client: 'SaaS',
    desc: 'Vi tar bort repetitivt arbete med agenter som sköter kundtjänst, lead-hantering, research och interna processer — end-to-end.' },
  { tag: 'Marketing', name: 'Digital marknadsföring', client: 'E-handel',
    desc: 'Datadriven marknadsföring med AI i kärnan — kampanjstrategi, annonsproduktion i skala, målgruppsanalys och löpande optimering.' },
  { tag: 'Marketing', name: 'Annonsproduktion i skala', client: 'Retail',
    desc: 'Vi producerar stora mängder kreativt material och testar oss fram snabbare än en klassisk byrå.' },
  { tag: 'AI Video', name: 'AI-reklamfilm', client: 'Brand',
    desc: 'Reklamfilm och videoinnehåll via vår egen self-hosted AI-videopipeline, körd på vår egen hårdvara — produktfilmer, annonser och brand-content utan traditionella ledtider.' },
  { tag: 'AI Video', name: 'Videoproduktion', client: 'DTC',
    desc: 'Högkvalitativt rörligt material producerat på vår egen hårdvara — utan de kostnader och ledtider som traditionell filmproduktion kräver.' },
  { tag: 'AI Software', name: 'AI-mjukvara', client: 'Fintech',
    desc: 'Vi utvecklar AI-driven mjukvara åt kunder — från kundanpassade verktyg till fullständiga produkter — med moderna stackar och egen modelldrift där det behövs.' },
  { tag: 'Infrastructure', name: 'EU GPU-infrastruktur', client: 'Enterprise',
    desc: 'Egna servrar med kraftfulla GPU:er colocated i EU och open source-modeller. Vi äger kapaciteten istället för att betala per API-anrop — kostnadseffektivt, säkert och snabbt.' },
  { tag: 'Infrastructure', name: 'Datasäkerhet & integritet', client: 'Offentlig sektor',
    desc: 'EU-hosting utan data som läcker till tredjepartsmoln — full datakontroll för våra kunder.' },
  { tag: 'Strategy', name: 'End-to-end partner', client: 'Scale-up',
    desc: 'Vi riktar oss mot företag som vill dra nytta av AI men saknar egen kompetens att bygga det. Vi är partnern som gör det åt dem — från strategi till leverans.' },
];

// ---- rewrite projects ------------------------------------------------------
const pf = fs.readdirSync(CMS).find((x) => x.startsWith('projects'));
const projects = JSON.parse(fs.readFileSync(path.join(CMS, pf), 'utf8'));
projects.forEach((p, i) => {
  const e = POOL[i % POOL.length];
  p.name = e.name;
  p.description = e.desc;
  p.clientName = e.client;
  p.tags = e.tag;
  p.slug = e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + i;
});
fs.writeFileSync(path.join(CMS, pf), JSON.stringify(projects));
console.log(`rewrote ${projects.length} projects`);

// ---- metadata --------------------------------------------------------------
const mf = fs.readdirSync(CMS).find((x) => x.startsWith('metadata'));
const meta = JSON.parse(fs.readFileSync(path.join(CMS, mf), 'utf8'));
meta.title = 'Nileon — AI-byrå';
meta.description =
  'Vi är en AI-byrå som hjälper företag att växa genom att bygga in AI i deras marknadsföring, innehåll och interna processer. Hela vår produktion är byggd kring AI från grunden, och vi driver vår egen GPU-infrastruktur i EU.';
fs.writeFileSync(path.join(CMS, mf), JSON.stringify(meta));
console.log('rewrote metadata');

// ---- contact ---------------------------------------------------------------
const cf = fs.readdirSync(CMS).find((x) => x.startsWith('contact'));
const contact = JSON.parse(fs.readFileSync(path.join(CMS, cf), 'utf8'));
if (Array.isArray(contact.links)) {
  for (const l of contact.links) {
    if (l.title === 'Email') l.url = 'mailto:hello@nileon.ai';
    else if (/instagram|linkedin|x|twitter|newsletter|privacy/i.test(l.title + l.url)) l.url = '#';
  }
}
fs.writeFileSync(path.join(CMS, cf), JSON.stringify(contact));
console.log('rewrote contact');
