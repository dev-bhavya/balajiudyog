// Tiny static generator. Run: node build.mjs   (SITE_URL=https://user.github.io/repo node build.mjs)
// Output: plain HTML/CSS/JS in ./site  (no runtime dependency).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildDepth, layer, meltField, meltTag } from './depth.mjs';
// Hero drawing (animated SVG, CSS inside). Inlined, not <img>, so prefers-reduced-motion stops its animation everywhere.
const HERO_ART = fs.readFileSync(new URL('./art/hero-furnace.svg', import.meta.url), 'utf8')
  .replace(/<!--[\s\S]*?-->/g, '').replace(/\n\s*/g, ' ')
  .replace('<svg ', '<svg role="img" aria-label="Illustration: a worker in orange overalls watching an induction furnace pour molten steel into a ladle" ');

const SITE_URL = (process.env.SITE_URL || 'https://dev-bhavya.github.io/balajiudyog').replace(/\/$/, '');
const OUT = path.resolve(process.env.OUT_DIR || 'site'); // OUT_DIR: build a copy elsewhere (e.g. a design trial) without touching site/; copy site/assets there first
const CO = {
  name: 'Balaji Udyog',           // legal trade name confirmed by owner
  short: 'Balaji Udyog',
  since: 1974,
  foundedAs: 'Punjab Engineering Products',  // original name 1974–2023
  renamed: 2023,
  founder: 'Late Sh. Balkrishan Goyal',
  phone: '+91-98151-06921',
  phoneTel: '+919815106921',
  phone2: '+91-161-4501341',
  phone2Tel: '+911614501341',
  maps: 'https://www.google.com/maps?ll=30.891238,75.902343&z=16&t=m&hl=en-GB&gl=US&mapclient=embed&cid=8357689389249185297',
  wa: '919815106921',              // WhatsApp number for all chat links and inquiries
  email: 'balajiudyog1945@gmail.com',
  contact: 'Rachit Goyal (Business Head)',
  street: 'E-115, Phase-4, Focal Point',
  city: 'Ludhiana', region: 'Punjab', zip: '141010',
  hours: 'Mon–Sat, 9 am – 6 pm',
  indiamart: 'https://www.indiamart.com/balaji-udyog-ludhiana/',
  vision: 'To expand our reach across India, embrace new technologies, and create opportunities for future generations.',
  mission: 'We deliver high-quality products with honesty, reliability, timely support, and complete customer satisfaction.',
  values: ['Quality', 'Trust', 'Honesty'],
  topProducts: ['CPC', 'Castables', 'Ramming Mass'],  // top 3 by sales per owner
  adProduct: 'Coilcoat and Ash Coilcoat',             // first ad push per owner
  customers: '50+',
  delivery: 'Same-day delivery in Punjab. Pan-India delivery available.',
  credit: true,
  techHelp: true,
  testCerts: true,
};
const ADDR = `${CO.street}, ${CO.city}-${CO.zip}, ${CO.region}, India`;

// ---------- DATA ----------
const PRODUCTS = [
  {
    slug: 'silica-ramming-mass', star: true, name: 'Silica Ramming Mass', cat: 'Ramming Mass', img: 'premix.webp',
    kw: 'silica ramming mass manufacturer in Ludhiana',
    title: 'Silica Ramming Mass Supplier in Ludhiana',
    desc: 'Silica ramming mass (SRM) for induction furnace lining. Supplied from Ludhiana in 50 kg bags to steel plants and foundries across India. Get a quote.',
    lead: 'Silica ramming mass is the acidic lining material rammed into induction furnaces used for melting steel and iron. Balaji Udyog has supplied furnace lining material since 1974.',
    uses: ['Lining of induction furnaces in steel plants', 'Lining for foundry melting furnaces', 'Metallurgical units that need acidic lining'],
    specs: [['Type', 'Acidic silica ramming mass'], ['Silica grade', 'SRM 98.5% (as printed on our pack)'], ['Packing', '50 kg gross weight bag'], ['Origin', 'Made in India'], ['Grain size and sintering data', 'Data sheet on request']],
    faqs: [['What is silica ramming mass used for?', 'It is rammed in a thin layer between the induction coil and the molten metal. It forms the working lining of the furnace.'], ['What pack size do you supply?', 'Our standard pack is a 50 kg bag.'], ['Can I get a data sheet?', 'Yes. Send an inquiry and we will share the technical data sheet.']],
    related: ['premix-ramming-mass', 'coilcoat'],
  },
  {
    slug: 'premix-ramming-mass', star: true, name: 'Premix Ramming Mass (Boron / Boric)', cat: 'Ramming Mass', img: 'premix.webp',
    kw: 'premix ramming mass boric acid Ludhiana',
    title: 'Premix Ramming Mass with Boric Acid, Ludhiana',
    desc: 'Premixed silica ramming mass with boron or boric acid, ready to use for induction furnace lining. 50 kg bags from Balaji Udyog, Ludhiana. Ask for a quote.',
    lead: 'Our premix ramming mass is silica ramming mass that is already mixed with boron or boric acid. It comes ready to use, so there is no mixing at your site.',
    uses: ['Ready-to-use lining for induction furnaces', 'Plants that want the same mix in every heat', 'Steel plants and foundries'],
    specs: [['Type', 'Premixed silica ramming mass'], ['Binder', 'Boron / boric acid (premixed)'], ['Silica grade', 'SRM 98.5% (as printed on our pack)'], ['Packing', '50 kg gross weight bag'], ['Origin', 'Made in India'], ['Chemical analysis', 'Data sheet on request']],
    faqs: [['What does premix mean?', 'The boric acid or boron oxide is already mixed in the factory. You open the bag and ram it.'], ['Do you also sell boric acid separately?', 'Yes. Boric acid powder is part of our range. Ask us in the inquiry form.'], ['What is the bag size?', '50 kg.']],
    related: ['silica-ramming-mass', 'coilcoat'],
  },
  {
    slug: 'coilcoat', star: true, name: 'Coilcoat and Ash Coilcoat', cat: 'Refractory Castables', img: 'ashheat.webp',
    kw: 'coil coat refractory castable induction furnace',
    title: 'Coilcoat Refractory Castable for Induction Furnace',
    desc: 'Coilcoat and Ash Coilcoat: high alumina coil coating for induction furnaces. Strong adhesion to the coil, longer coil life. Official channel of Orient Ceratech.',
    lead: 'Coilcoat protects the induction furnace coil. It is a high alumina castable with strong adhesion to the coil and low impurities. We are the official channel of Orient Ceratech Limited (an Ashapura Group company).',
    uses: ['Coating of induction furnace coils', 'Longer coil life', 'Lower material cost per heat'],
    specs: [['Type', 'High alumina refractory castable'], ['Grades', 'Coilcoat, Ash Coilcoat'], ['Main benefits', 'Strong adhesion to coil, low impurities, good shelf life'], ['Brand', 'Orient Ceratech Limited (Ashapura Group)'], ['Alumina %, bulk density', 'Data sheet on request']],
    faqs: [['Is this an original Orient Ceratech product?', 'Yes. Balaji Udyog is the official channel for Orient Ceratech Limited, an Ashapura Group company.'], ['What is the shelf life?', 'Please ask us for the shelf life of the current batch.']],
    related: ['ashheat-castables', 'silica-ramming-mass'],
  },
  {
    slug: 'ashheat-castables', name: 'Ashheat-A and Ashheat-K Castables', cat: 'Refractory Castables', img: 'ashheat.webp',
    kw: 'refractory castable supplier Ludhiana',
    title: 'Ashheat-A / Ashheat-K Refractory Castable, Ludhiana',
    desc: 'Ashheat-A and Ashheat-K high alumina refractory castables for extreme heat. Official Orient Ceratech channel partner in Ludhiana. Request a quote.',
    lead: 'Ashheat-A and Ashheat-K are high performance refractory castables made to handle extreme heat in industrial use. Balaji Udyog is the official channel of Orient Ceratech Limited (an Ashapura Group company).',
    uses: ['Industrial furnace and kiln linings', 'Steel plants and metallurgical units', 'Repair and patching work'],
    specs: [['Type', 'High alumina refractory castable'], ['Grades', 'Ashheat-A, Ashheat-K'], ['Brand', 'Orient Ceratech Limited (Ashapura Group)'], ['Main benefits', 'High alumina, low impurities, excellent resistance'], ['Technical values', 'Data sheet on request']],
    faqs: [['What is the difference between Ashheat-A and Ashheat-K?', 'They are two grades. Send us your furnace and temperature details and we will suggest the right one.'], ['Is the older name Whytheat the same range?', 'Yes, the range is also listed as Whytheat A and Whytheat K.']],
    related: ['coilcoat', 'silica-ramming-mass'],
  },
  {
    slug: 'calcined-petroleum-coke', star: true, name: 'Calcined Petroleum Coke (CPC) and Carbon Raiser', cat: 'Carbon Additives', img: 'premix.webp', // PLACEHOLDER image, replace with the real product photo
    kw: 'calcined petroleum coke supplier in Ludhiana',
    title: 'Calcined Petroleum Coke (CPC) Supplier in Ludhiana',
    desc: 'Calcined Petroleum Coke (CPC) and carbon raiser with at least 99% fixed carbon for steel and foundry use. Imported, supplied from Ludhiana. Get a quote.',
    lead: 'We import top quality carbon raiser. It is used in steelmaking and foundries to raise the carbon in molten iron and steel, which adds strength, hardness and durability.',
    uses: ['Raise carbon in molten steel and iron', 'Foundry carbon raiser', 'Steel plants'],
    specs: [['Product', 'Calcined Petroleum Coke (CPC), CAC'], ['Fixed carbon', 'At least 99% (CPC)'], ['Nature', 'High carbon, electrically conductive'], ['Source', 'Imported'], ['Size, sulphur, moisture', 'Data sheet on request']],
    faqs: [['What does CPC do in a furnace?', 'It adds carbon to the melt so the final steel or iron reaches the carbon level you need.'], ['Is the material imported?', 'Yes. We import carbon raiser and graphite lumps for Indian steel and foundry users.']],
    related: ['graphite-lumps', 'silica-ramming-mass'],
  },
  {
    slug: 'graphite-lumps', name: 'Graphite Lumps and Graphite Fine', cat: 'Carbon Additives', img: 'premix.webp', // PLACEHOLDER image, replace with the real product photo
    kw: 'graphite lumps supplier Ludhiana',
    title: 'Graphite Lumps and Fine Graphite Supplier, Ludhiana',
    desc: 'Graphite lumps and fine graphite for steelmaking and foundry carbon addition. Imported and supplied from Ludhiana. Send an inquiry for price.',
    lead: 'We import graphite lumps and graphite fine for the steelmaking and foundry industries. They raise the carbon content of molten iron and steel.',
    uses: ['Carbon addition in steelmaking', 'Foundry use', 'Metallurgical units'],
    specs: [['Product', 'Graphite lumps, graphite fine'], ['Source', 'Imported'], ['Use', 'Carbon raiser for molten iron and steel'], ['Carbon %, size range', 'Data sheet on request']],
    faqs: [['Do you stock both lumps and fine?', 'Both are in our range. Tell us the size you need in the inquiry.']],
    related: ['calcined-petroleum-coke', 'coilcoat'],
  },
];
// ---------- TECHNICAL DATA (catalogue) ----------
// Source: owner content + IndiaMART listings (Dec 2026). Values are typical unless marked min/max.
// Conflicts between sources are listed in docs/product-data-review.md for the owner to confirm.
// basis: 'typ' typical, 'min' minimum, 'max' maximum, '' descriptive.
const ORIENT = { name: 'Orient Ceratech Limited', note: 'An Ashapura Group company. Balaji Udyog is the official channel since 2019. Authorisation letter on request.' };
const TECH = {
  'silica-ramming-mass': {
    code: 'BU-RM-01', form: 'Dry powder, white', origin: 'Made in India', brand: null,
    stats: [['SiO₂', '96–98%'], ['Grain size', '0–5 mm'], ['Service temp.', '1700–1750 °C'], ['Pack', '50 kg']],
    chem: [['SiO₂ (silica)', '96–98 %', 'typ'], ['Al₂O₃ (alumina)', '1 %', 'max'], ['Fe₂O₃ (iron oxide)', '0.5 %', 'max']],
    phys: [['Lining type', 'Acidic', ''], ['Grain size', '0–5 mm', ''], ['Service temperature', '1700–1750 °C', ''], ['Grade on pack', 'SRM 98.5%', '']],
    pack: [['Packing', '50 kg bag', ''], ['Binder', 'Added at site (boric acid / boron oxide)', '']],
    apps: ['Induction furnace lining (steel and iron)', 'Foundry melting furnaces', 'Steel casting units'],
  },
  'premix-ramming-mass': {
    code: 'BU-RM-02', form: 'Dry powder, white, premixed', origin: 'Made in India', brand: null,
    stats: [['SiO₂', '96–98%'], ['Bulk density', '2.2 g/cc'], ['Service temp.', '1700–1750 °C'], ['Pack', '50 kg']],
    chem: [['SiO₂ (silica)', '96–98 %', 'typ'], ['Al₂O₃ (alumina)', '1 %', 'max'], ['Fe₂O₃ (iron oxide)', '0.5 %', 'max'], ['Binder', 'Boron oxide / boric acid, premixed', '']],
    phys: [['Grain size', '0–5 mm (custom gradation on request)', ''], ['Grain shape', 'Sub-angular to sub-rounded', ''], ['Apparent bulk density', '2.2 g/cc', 'typ'], ['PCE', 'Orton cone 32–32.5', ''], ['True porosity', '13.5 %', 'max'], ['Service temperature', '1700–1750 °C', '']],
    pack: [['Packing', '50 kg HDPE bag', ''], ['Sintering agent', 'Not needed, already mixed', '']],
    apps: ['Induction furnace acidic lining', 'Ladle lining', 'Steel casting and foundry melting'],
  },
  coilcoat: {
    code: 'OC-CC-01', form: 'Heat-setting powder', origin: 'Made in India', brand: ORIENT,
    stats: [['Al₂O₃', '≈ 88.7%'], ['Max. service', '1800 °C'], ['Shelf life', '6 months'], ['Pack', '25 kg']],
    chem: [['Al₂O₃ (alumina)', '88.7 %', 'typ'], ['Fe₂O₃ (iron oxide)', '1.05 %', 'typ']],
    phys: [['Type', 'High alumina coil coating castable', ''], ['Setting', 'Heat setting', ''], ['Max. service temperature', '1800 °C', ''], ['Grades', 'Coilcoat, Ash Coilcoat', '']],
    pack: [['Packing', '25 kg bag', ''], ['Shelf life', '6 months', ''], ['Storage', 'Cool and dry place', '']],
    apps: ['Coating of induction furnace coils', 'Longer coil life', 'Lower material cost per heat'],
  },
  'ashheat-castables': {
    code: 'OC-AH-01', form: 'Heat-setting powder', origin: 'Made in India', brand: ORIENT,
    stats: [['Al₂O₃', '60–90%'], ['Max. service', 'up to 1800 °C'], ['Shelf life', '12 months'], ['Pack', '25 kg']],
    grades: { head: ['Grade', 'Al₂O₃', 'Max. service', 'Best for'], rows: [
      ['Ashheat-A (Whytheat A)', '80–90 %', '1800 °C', 'Boilers, steel ladles, furnace roofs, tundish, rotary kilns. Low iron and silica.'],
      ['Ashheat-K (Whytheat K)', '60–70 %', '1600 °C', 'Boilers, steel ladles, tundish, foundry, blast furnace areas. Resists CO attack.'] ] },
    chem: [['Al₂O₃ (alumina)', '60–90 % by grade', ''], ['Fe₂O₃, SiO₂', 'Low (see TDS)', '']],
    phys: [['Type', 'High alumina refractory castable', ''], ['Setting', 'Heat setting', '']],
    pack: [['Packing', '25 kg bag', ''], ['Shelf life', '12 months', ''], ['Storage', 'Cool and dry place', '']],
    apps: ['Steel ladles and tundish', 'Boilers and furnace roofs', 'Rotary kilns and foundry furnaces', 'Repair and patching'],
  },
  'calcined-petroleum-coke': {
    code: 'BU-CA-01', form: 'Granules, black', origin: 'Imported', brand: null,
    stats: [['Fixed carbon', '≥ 99%'], ['Sulphur', '≤ 1.5%'], ['Size', '1–5 mm'], ['Pack', '50 kg']],
    grades: { head: ['Grade', 'Fixed carbon', 'Sulphur', 'Ash', 'Volatile matter', 'Pack'], rows: [
      ['CPC (calcined petroleum coke)', '99 % min', '1.5 % max', '0.5 % max', '0.5 % max', '50 kg PP sack'],
      ['Carbon raiser (foundry)', '90 %', '0.3 % max', '8 % max', '1 % max', '25 kg bag'] ] },
    chem: [['Fixed carbon', '99 %', 'min'], ['Sulphur', '1.5 %', 'max'], ['Ash', '0.5 %', 'max'], ['Volatile matter', '0.5 %', 'max'], ['Moisture', '0.1 %', 'max'], ['Silicon (Si)', '0.05 %', 'max'], ['Iron (Fe)', '0.04 %', 'max'], ['Vanadium (V)', '0.03 %', 'max'], ['Nickel (Ni)', '0.02 %', 'max']],
    phys: [['Size', '1–5 mm', ''], ['Real density', '2.05 g/cc', 'min'], ['Form', 'Granules', '']],
    pack: [['Packing', '50 kg PP sack (CPC), 25 kg bag (carbon raiser)', '']],
    apps: ['Raise carbon in molten steel and iron', 'Foundry recarburizer', 'Steel melting shops'],
  },
  'graphite-lumps': {
    code: 'BU-CA-02', form: 'Lumps and fines', origin: 'Imported', brand: null,
    stats: [['Ash', '≈ 0.5%'], ['Sulphur', '< 0.6%'], ['Size', '0–100 mm'], ['Temp. limit', '2000 °C']],
    chem: [['Ash (air-dried basis)', '0.5 %', 'typ'], ['Sulphur (air-dried basis)', '0.6 %', 'max'], ['Total moisture (as received)', '0.2 %', 'typ']],
    phys: [['Density', '2.0 g/cc', 'typ'], ['Size', '0–100 mm lumps; fines on request', ''], ['Temperature limit', '2000 °C', ''], ['Grade', 'High purity', '']],
    pack: [['Packing', 'On request', '']],
    apps: ['Carbon raiser in steelmaking', 'Foundry use', 'Foundry facings and coatings'],
  },
};
// Ancillary items (no page of their own yet)
const ANCILLARY = [
  { name: 'Boric Acid Powder', use: 'Binder / sintering agent for silica ramming mass.', specs: [['Purity', '99 %'], ['Boron (B)', '17 %'], ['Grade', 'Industrial'], ['Pack', '50 kg HDPE bag'], ['Origin', 'Made in India']] },
  { name: 'Unexpanded Perlite Ore', use: 'Slag coagulant. Expands above 800 °C on liquid metal and gathers slag for easy removal.', specs: [['Grade', 'CG251'], ['Particle size', '0–3 mm'], ['Bulk density', '1100–1200 kg/m³'], ['Pack', '25 kg PP sack'], ['Shelf life', '6 months']] },
];
const DOCS = [['Technical data sheet (TDS)', 'Chemistry and physical values for the current batch.'], ['Material safety data sheet (MSDS)', 'Handling, storage and safety information.'], ['Batch test certificate', 'Supplied with your order.'], ['Brand authorisation letter', 'For Orient Ceratech products.']];

const ALSO = ['Boric Acid Powder', 'Unexpanded Perlite Ore', 'Acidic Ramming Mass', 'Fire bricks and industrial refractory components'];

const POSTS = [
  { slug: 'how-to-choose-ramming-mass-for-induction-furnace', title: 'How to choose ramming mass for an induction furnace', desc: 'Four checks before you buy ramming mass: metal type, temperature, bag grade and supplier support.',
    body: ['<p>The lining decides how many heats your induction furnace gives before relining. Use these four checks when you buy ramming mass.</p>',
      '<h2>1. Know what you melt</h2><p>Steel and iron need acidic (silica) lining in most plants. Special alloys can need a different lining. Tell your supplier the metal and the grade.</p>',
      '<h2>2. Check the silica grade</h2><p>Ask for the silica percentage and the chemical analysis on a data sheet. Our pack carries SRM 98.5%.</p>',
      '<h2>3. Decide between plain and premix</h2><p>Premix has the boric acid already mixed in. It gives the same mix every time and saves work at site.</p>',
      '<h2>4. Look at supply, not just price</h2><p>A lining that arrives late stops your furnace. Check pack size, lead time and who you call when there is a problem.</p>'] },
  { slug: 'silica-vs-premix-ramming-mass', title: 'Silica ramming mass vs premix ramming mass', desc: 'What is the difference between plain silica ramming mass and premix with boric acid, and when to use each.',
    body: ['<p>Both are silica based. The difference is the binder.</p>',
      '<h2>Plain silica ramming mass</h2><p>You add boric acid or boron oxide at your plant. Some plants like to control the dose themselves.</p>',
      '<h2>Premix ramming mass</h2><p>Boron or boric acid is mixed at the factory. You get a ready mix, so the dose is the same in every bag.</p>',
      '<h2>Which one?</h2><p>Plants with a trained lining crew may prefer plain. Plants that want less variation and less handling often choose premix. Ask us for a trial bag.</p>'] },
  { slug: 'cpc-vs-graphite-carbon-raiser', title: 'CPC vs graphite as carbon raiser', desc: 'A short guide to Calcined Petroleum Coke and graphite lumps as carbon raisers in steel and foundry melting.',
    body: ['<p>Carbon raisers add carbon to molten steel and iron. Two common choices are Calcined Petroleum Coke (CPC) and graphite.</p>',
      '<h2>CPC</h2><p>CPC is high in carbon (at least 99% fixed carbon for the grade we supply) and conducts electricity.</p>',
      '<h2>Graphite lumps and fine</h2><p>Graphite is used where the process needs it. Size matters: lumps and fine behave differently in the bath.</p>',
      '<h2>How to choose</h2><p>Match the carbon source to your furnace, your grade and your cost target. Send us your numbers and we will suggest one.</p>'] },
];

// ---------- HELPERS ----------
// Asset version = short hash of the file, so browsers fetch the new file after every change.
const ver = (rel) => { try { return crypto.createHash('md5').update(fs.readFileSync(path.join(OUT, rel))).digest('hex').slice(0, 8); } catch { return '1'; } };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const write = (rel, html) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
const sitemap = [];

// Official Make in India logo: drop make-in-india.png/.svg/.webp into site/assets/img/ to use it.
const MII_IMG = ['make-in-india.svg', 'make-in-india.png', 'make-in-india.webp'].find(f => fs.existsSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'site/assets/img', f)));
const ICON = {
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm7 1.5V8h4.5zM8 12v1.6h8V12zm0 3.4V17h8v-1.6zm0-6.8v1.6h4V8.6z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2.4V17h16V7.4l-8 5.3zM5.6 7l6.4 4.2L18.4 7z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
  factory: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 21V11l6 3v-3l6 3V3h2.6l.8 10H22v8zm4-4v2h2v-2zm5 0v2h2v-2zm5 0v2h2v-2z"/></svg>',
  crucible: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h14l-1.6 9.2A4.5 4.5 0 0 1 11 17H9a4.5 4.5 0 0 1-4.4-3.8zm14 1h3.5a1.2 1.2 0 0 1 0 2.4H17zM9.2 18.5h1.6L10 22z"/></svg>',
  rolls: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0-2.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM17 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0-2.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM1 13h22v2.5H1zM3 18h18v3H3z"/></svg>',
  ingot: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12l3 5H3zM2.5 13h8.5l1 6H1.5zm10.5 0h8.5l1 6H12z"/></svg>',
  anvil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h14c1 2 3 3 6 3v1.5h-6V12a3 3 0 0 0 2 2.8V17H6v-2.2A3 3 0 0 0 8 12v-1.5H2zm3 12.5h14V21H5z"/></svg>',
  thermo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v8.3a5 5 0 1 0 6 0V5a3 3 0 0 0-3-3zm0 18a3 3 0 0 1-1-5.8V8h2v6.2A3 3 0 0 1 12 20zM17 5h4v1.6h-4zm0 3.2h3v1.6h-3z"/></svg>',
  fire: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4-3 5-3 9a3 3 0 0 0 6 0c0-1-.5-2-1-3 3 1 5 4 5 7a7 7 0 0 1-14 0c0-6 7-7 7-13z"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
  truck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h11v9H3zM14 8h4l3 3v3h-7zM6.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg>',
  box: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7zm0 2.2 6.5 3.6L12 11.4 5.5 7.8zM5 9.5l6 3.3v6.6l-6-3.3zm14 0v6.6l-6 3.3v-6.6z"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.100.4 2.300.6 3.600.6.600 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.500c.600 0 1 .4 1 1 0 1.300.2 2.500.6 3.600.1.300 0 .7-.2 1z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.200 14.800l-.3-.2-2.500.7.700-2.400-.2-.3A8 8 0 0 1 12 4zm-3 4c-.3 0-.7.200-.900.600-.3.500-.7 1.300-.1 2.500.6 1.200 2 3 4.100 4 1.800.8 2.400.7 2.900.6.500-.1 1.200-.6 1.400-1.200.1-.5.1-.9 0-1l-1.600-.8c-.2-.1-.4 0-.5.100l-.6.800c-.1.100-.3.200-.5.100-.9-.4-2-1.200-2.700-2.400-.1-.2 0-.4.100-.5l.4-.5c.1-.2.100-.3 0-.5l-.7-1.700c-.1-.3-.3-.3-.5-.3z"/></svg>',
};

const jsonld = o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const orgLd = () => ({
  '@context': 'https://schema.org', '@type': ['Organization', 'LocalBusiness'],
  name: CO.name, url: SITE_URL + '/', foundingDate: String(CO.since), email: CO.email, telephone: CO.phoneTel,
  logo: SITE_URL + '/assets/img/' + LOGO_FILE, image: SITE_URL + '/assets/img/furnace.webp',
  address: { '@type': 'PostalAddress', streetAddress: CO.street, addressLocality: CO.city, addressRegion: CO.region, postalCode: CO.zip, addressCountry: 'IN' },
  sameAs: [CO.indiamart], areaServed: 'IN',
});
const crumbLd = (items, root) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it[0], item: SITE_URL + '/' + it[1] })) });

// ---------- LAYOUT ----------
function layout({ rel, title, desc, body, depth, ld = [], noindex = false, lp = false, og = 'furnace.webp', bodyClass = '', root = '' }) {
  // root: absolute base for pages served from any path (404), so links and assets resolve on a GitHub Pages subpath
  const R = root || (depth === 0 ? './' : '../'.repeat(depth));
  logo.R = R;
  const url = SITE_URL + '/' + rel;
  if (!noindex) sitemap.push(url);
  const nav = [['products/', 'Products'], ['industries/', 'Industries'], ['about/', 'About'], ['blog/', 'Blog'], ['catalogue/', 'Catalogue'], ['contact/', 'Contact']];
  const cur = (h) => rel.startsWith(h) ? ' aria-current="page"' : '';
  const header = lp ? `<header class="hdr"><div class="wrap hdr-in"><a class="logo" href="${R}">${logo()}</a><a class="btn btn-gold" data-track="call" href="tel:${CO.phoneTel}">${ICON.phone} ${CO.phone}</a></div></header>` :
    `<header class="hdr"><div class="wrap hdr-in"><a class="logo" href="${R}">${logo()}</a>
<input type="checkbox" id="mt" class="mt" aria-label="Menu"><label for="mt" class="mt-l" aria-hidden="true"><span></span></label>
<nav class="nav" aria-label="Main">${nav.map(n => `<a href="${R}${n[0]}"${cur(n[0])}>${n[1]}</a>`).join('')}</nav>
<div class="hdr-act"><a class="hdr-call" data-track="call" href="tel:${CO.phoneTel}" aria-label="Call ${CO.phone}" title="Call ${CO.phone}">${ICON.phone}</a><a class="btn btn-gold" href="${R}contact/#quote">Get Quote</a></div></div></header>`;
  const footer = lp ? `<footer class="ftr"><div class="wrap"><p>&copy; ${new Date().getFullYear()} ${CO.name}, ${CO.city}. Since ${CO.since}.</p></div></footer>` :
    `<footer class="ftr"><div class="wrap"><div class="ftr-cta"><div><h2>Need ramming mass, castables or CPC?</h2><p>Send the product, quantity and location. We reply with price and dispatch time in one working day.</p></div><div class="ftr-cta-b"><a class="btn btn-lg" href="${R}contact/#quote">Get a Quote</a><a class="btn btn-lg btn-ghost" data-track="call" href="tel:${CO.phoneTel}">${ICON.phone} ${CO.phone}</a></div></div></div>
<div class="wrap ftr-g">
<div><a class="logo" href="${R}">${logo()}</a><p style="margin:12px 0 0;max-width:30ch;line-height:1.65">Furnace lining and carbon materials for steel plants and foundries. Since ${CO.since}.</p></div>
<div><h3>Products</h3><ul>${PRODUCTS.map(p => `<li><a href="${R}products/${p.slug}/">${esc(p.name)}</a></li>`).join('')}</ul></div>
<div><h3>Company</h3><ul><li><a href="${R}about/">About us</a></li><li><a href="${R}industries/">Industries</a></li><li><a href="${R}blog/">Blog</a></li><li><a href="${R}catalogue/">Download catalogue</a></li><li><a href="${R}contact/">Contact</a></li></ul></div>

</div>
<div class="wrap ftr-contact"><h3>Contact</h3><address class="ftr-ct">
<div>${ICON.pin}<p><strong>${CO.name}</strong>${esc(CO.street)}, ${CO.city}-${CO.zip}, ${CO.region}<br><span>${CO.hours}</span><br><a class="ftr-map" data-track="directions" href="${esc(CO.maps)}" target="_blank" rel="noopener">View on Google Maps &rarr;</a></p></div>
<div>${ICON.phone}<p><strong>Call</strong><a data-track="call" href="tel:${CO.phoneTel}">${CO.phone}</a><br><a href="tel:${CO.phone2Tel}">${CO.phone2}</a></p></div>
<div>${ICON.wa}<p><strong>WhatsApp</strong><a data-track="whatsapp" href="https://wa.me/${CO.wa}" rel="noopener">+${CO.wa.slice(0, 2)} ${CO.wa.slice(2, 7)} ${CO.wa.slice(7)}</a></p></div>
<div>${ICON.mail}<p><strong>Email</strong><a data-track="email" href="mailto:${CO.email}">${CO.email}</a></p></div>
</address></div>
${'' /* Make in India footer logo, hidden for now. To show it again, replace this line with:
MII_IMG ? `<div class="wrap ftr-mid"><div class="mii-card"><img class="mii-img" src="${R}assets/img/${MII_IMG}" alt="Make in India" width="467" height="213" loading="lazy"></div></div>` : ''
*/}
<div class="wrap ftr-b"><span>&copy; ${new Date().getFullYear()} ${CO.name}. All rights reserved.</span><span><a href="${R}privacy/">Privacy</a> &middot; <a href="${R}terms/">Terms</a></span></div></footer>`;
  const sticky = `<div class="sticky" role="group" aria-label="Quick contact"><a data-track="call" href="tel:${CO.phoneTel}">${ICON.phone} Call</a><a data-track="whatsapp" href="https://wa.me/${CO.wa}?text=${encodeURIComponent('Hello Balaji Udyog, I need a quote for ')}" rel="noopener">${ICON.wa} WhatsApp</a><a class="q" href="${R}${lp ? '#quote' : 'contact/#quote'}">Get Quote</a></div>`;
  return `<!doctype html>
<html lang="en-IN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta name="theme-color" content="#FF9933">
<meta property="og:type" content="website"><meta property="og:site_name" content="${CO.name}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE_URL}/assets/img/${og}"><meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}">
<link rel="icon" href="${R}assets/img/${ICON_FILE}" type="image/svg+xml">
<link rel="stylesheet" href="${R}assets/css/style.css?v=${ver('assets/css/style.css')}"><link rel="stylesheet" href="${R}assets/css/depth.css?v=${ver('assets/css/depth.css')}">
<script>document.documentElement.classList.add('js')</script>
<script defer src="${R}assets/js/config.js?v=${ver('assets/js/config.js')}"></script><script defer src="${R}assets/js/main.js?v=${ver('assets/js/main.js')}"></script><script defer src="${R}assets/js/fx.js?v=${ver('assets/js/fx.js')}"></script>
${ld.map(jsonld).join('\n')}
</head><body class="${bodyClass}"><div class="fx-glow" aria-hidden="true"></div>
<a class="skip" href="#main">Skip to content</a>
${header}
<main id="main">${body}</main>
${footer}
${sticky}
<div id="consent" class="consent" hidden><p>We use cookies for basic site statistics. <a href="${R}privacy/">Details</a></p><button type="button" id="consent-ok" class="btn btn-sm">OK</button></div>
</body></html>`;
}
// Logo mark in use: 'logo-sun.svg' = BU on the sun (chosen 2026-12-28). Source: art/logo-gen.mjs writes both files.
const LOGO_FILE = 'logo-sun.svg';
const ICON_FILE = 'logo-sun-icon.svg'; // simplified sun for the browser tab (the full sun blurs at 16 px)
function logo() {
  return `<img class="lgi" src="${logo.R}assets/img/${LOGO_FILE}" alt="" width="52" height="52"><span class="lg"><b>BALAJI</b><em>Udyog</em></span>`;
}

// Quote form: 4 fields (product, quantity, name, WhatsApp number). Extras are optional and folded away.
// Submit opens WhatsApp with the inquiry typed out (free, lands on the owner's WhatsApp).
// If a Web3Forms key is set in config.js the same inquiry is also emailed in the background.
function form(id = 'quote') {
  const names = [...PRODUCTS.map(p => p.name), 'Other'];
  const SHORT = { 'silica-ramming-mass': 'Silica ramming mass', 'premix-ramming-mass': 'Premix ramming mass', coilcoat: 'Coilcoat', 'ashheat-castables': 'Ashheat castables', 'calcined-petroleum-coke': 'CPC / carbon raiser', 'graphite-lumps': 'Graphite' };
  const label = (n) => { const p = PRODUCTS.find(x => x.name === n); return p ? SHORT[p.slug] || p.name : n; };
  const chip = (n, i) => `<label class="qf-chip"><input type="radio" name="product" value="${esc(n)}"${i === 0 ? ' required' : ''}><span>${esc(label(n))}</span></label>`;
  return `<form class="qf" id="${id}" data-lead-form data-wa="${CO.wa}" method="post" action="https://api.web3forms.com/submit" novalidate>
<input type="hidden" name="access_key" value="" data-key>
<input type="hidden" name="subject" value="New inquiry - Balaji Udyog website">
<input type="hidden" name="from_name" value="Balaji Udyog Website">
<input type="hidden" name="page" value=""><input type="hidden" name="utm" value="">
<input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
<fieldset class="qf-set"><legend>What do you need?</legend><div class="qf-chips">${names.map(chip).join('')}</div></fieldset>
<div class="qf-qty"><label class="qf-f"><span>Quantity</span><input name="quantity" inputmode="decimal" placeholder="e.g. 10" autocomplete="off"></label>
<div class="qf-seg" role="radiogroup" aria-label="Unit"><label><input type="radio" name="unit" value="tonnes" checked><span>Tonnes</span></label><label><input type="radio" name="unit" value="bags (50 kg)"><span>Bags</span></label></div></div>
<div class="qf-two"><label class="qf-f"><span>Your name</span><input name="name" required autocomplete="name"></label>
<label class="qf-f"><span>WhatsApp number</span><input name="phone" type="tel" required autocomplete="tel" inputmode="tel" placeholder="98xxx xxxxx" pattern="[0-9 +()-]{10,16}"></label></div>
<details class="qf-more"><summary>Add company, city or a note</summary><div class="qf-two"><label class="qf-f"><span>Company</span><input name="company" autocomplete="organization"></label><label class="qf-f"><span>City</span><input name="city" autocomplete="address-level2"></label></div><label class="qf-f"><span>Note</span><textarea name="message" rows="2" placeholder="Furnace size, grade, delivery date"></textarea></label></details>
<button class="btn qf-go" type="submit" value="whatsapp">${ICON.wa} Send on WhatsApp</button>
<p class="qf-alt">or <button type="submit" value="email" class="qf-link">send by email</button> &middot; <a data-track="call" href="tel:${CO.phoneTel}">call ${CO.phone}</a></p>
<p class="qf-status" data-status role="status" aria-live="polite"></p></form>`;
}
const quoteBand = (R) => `<section class="qb" id="quote-band">${layer('shell')}<div class="wrap"><div class="qb-in">
<div class="qb-info"><p class="qb-eye">Get a quote</p><h2>Price and dispatch time in one working day</h2>
<p class="qb-lead">Pick a product and quantity. We reply on WhatsApp with price, pack size and dispatch date.</p>
<ol class="qb-steps"><li><b>1</b><span>Tell us the product and quantity</span></li><li><b>2</b><span>Get price and dispatch time, same working day</span></li><li><b>3</b><span>Material ships from Ludhiana</span></li></ol>
<div class="qb-direct"><span>Prefer to talk?</span><a data-track="call" href="tel:${CO.phoneTel}">${ICON.phone} ${CO.phone}</a><a data-track="whatsapp" href="https://wa.me/${CO.wa}" rel="noopener">${ICON.wa} WhatsApp</a><a data-track="directions" href="${esc(CO.maps)}" target="_blank" rel="noopener">${ICON.pin} Location</a></div>
<p class="qb-hours">${CO.hours}</p></div>
<div class="qb-card">${form('quote')}</div></div></div></section>`;

const prodCard = (p, R, enq = false) => `<div class="pc"><a class="pc-a" href="${R}products/${p.slug}/">${p.img ? `<img loading="lazy" width="400" height="300" src="${R}assets/img/${p.img}" alt="${esc(p.name)} bag by Balaji Udyog">` : `<div class="ph">${ICON.fire}<span>${esc(p.cat)}</span></div>`}<div class="pc-b"><small>${p.cat}</small><h3>${esc(p.name)}</h3><span class="more">View details &rarr;</span></div></a>${enq ? `<div class="pc-f"><a class="btn btn-sm" href="${R}contact/?product=${encodeURIComponent(p.name)}#quote">Enquire now</a></div>` : ''}</div>`;

// Home: vertical product menu + one product window (accessible tabs; without JS every panel shows)
// Short facts for the window: spec values that carry real data, without "(...)" notes.
const facts = (p) => p.specs.filter(([, v]) => !/on request/i.test(v)).slice(0, 3).map(([k, v]) => [k, v.replace(/\s*\(.*?\)/g, '')]);
const firstSentence = (t) => (t.match(/^.*?\.(\s|$)/) || [t])[0].trim();
const productExplorer = (R) => {
  const list = [...PRODUCTS.filter(p => p.star), ...PRODUCTS.filter(p => !p.star)];
  const tabs = list.map((p, i) => `<button type="button" role="tab" id="pt-${p.slug}" aria-controls="pp-${p.slug}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span>${esc(p.name)}</span></button>`).join('');
  const panels = list.map((p, i) => `<article class="px-panel" role="tabpanel" id="pp-${p.slug}" aria-labelledby="pt-${p.slug}"${i ? ' data-hidden' : ''}>
<div class="px-media">${p.img ? `<img loading="lazy" width="800" height="600" src="${R}assets/img/${p.img}" alt="${esc(p.name)} pack by Balaji Udyog">` : `<div class="px-ph">${ICON.fire}</div>`}</div>
<div class="px-body"><p class="px-cat">${esc(p.cat)}</p><h3>${esc(p.name)}</h3><p class="px-lead">${esc(firstSentence(p.lead))}</p>
<dl class="px-facts">${facts(p).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<div class="px-cta"><a class="btn" href="${R}contact/?product=${encodeURIComponent(p.name)}#quote">Enquire now</a><a class="btn-link" href="${R}products/${p.slug}/">Full details &rarr;</a></div></div>
</article>`).join('');
  return `<section class="sec px-sec">${layer('mica')}<div class="wrap"><h2>What goes into your furnace</h2><p class="sub">Lining, castables and carbon additives. 50 kg bags, ready to dispatch.</p>
<div class="px"><div class="px-menu" role="tablist" aria-orientation="vertical" aria-label="Products">${tabs}<a class="px-all" href="${R}products/">All products &rarr;</a></div>
<div class="px-stage">${panels}</div></div></div></section>`;
};

// ---------- PAGES ----------
function home() {
  const R = './';
  const body = `
<section class="hero"><div class="wrap hero-in"><div class="hero-t">
<p class="eyebrow">${CO.name} &middot; Ludhiana &middot; Since ${CO.since}</p>
<h1>Fifty years of keeping <em>furnaces running.</em></h1>
<p class="lead">Ramming mass, castables and carbon additives for steel plants and foundries. Dispatched from Ludhiana, same day across Punjab.</p>
<div class="cta"><a class="btn btn-lg" href="#quote-band">Get a Quote</a><a class="btn-link" data-track="catalogue" href="catalogue/">Download catalogue &rarr;</a></div></div>
<div class="hero-i">${meltField(true)}${HERO_ART}${meltTag()}</div></div></section>
<section class="strip"><div class="wrap strip-in">
<div>${ICON.shield}<b>Since ${CO.since}</b><span>Founded as Punjab Engineering Products</span></div>
<div>${ICON.check}<b>Brand you can verify</b><span>Official Orient Ceratech channel since 2019</span></div>
<div>${ICON.truck}<b>Same-day delivery</b><span>In Punjab. Pan-India available</span></div>
<div>${ICON.box}<b>One supplier</b><span>Ramming mass, castables, CPC, graphite</span></div>
</div></section>
<section class="sec about-band">${layer('sinter')}<div class="wrap about-in">
<div class="about-img collage">
<figure class="cl cl-1"><img loading="lazy" width="800" height="462" src="assets/img/warehouse.webp" alt="Balaji Udyog warehouse in Ludhiana"></figure>
<!-- PLACEHOLDER images (public domain, CC0 via rawpixel/Openverse). Replace with own plant photos. -->
<figure class="cl cl-2"><img loading="lazy" width="560" height="840" src="assets/img/ph-molten.webp" alt="Molten metal and sparks at a steel furnace"></figure>
<figure class="cl cl-3"><img loading="lazy" width="720" height="479" src="assets/img/ph-ladle.webp" alt="Ladle inside a steel melting shop"></figure>
</div>
<div class="about-txt">
<p class="eyebrow">Our story</p>
<h2>Started in ${CO.since}. Still a phone call away.</h2>
<p>${CO.founder} started this business in ${CO.city} in ${CO.since}, as ${CO.foundedAs}. For fifty years we have served steel plants and foundries that run hot: ramming mass, castables, carbon additives and refractory parts.</p>
<p>Today Rachit Goyal runs it as ${CO.name}, and the number on this website is his. Since 2019 we are also the official channel of <strong>Orient Ceratech Limited</strong> (Ashapura Group) for Coilcoat and Ashheat castables.</p><p class="vow">&ldquo;We create your steel better.&rdquo;<span>Our promise</span></p>
<div class="cta"><a class="btn btn-lg" href="contact/#quote">Get in touch</a><a class="btn-link" href="about/">Know more about us &rarr;</a></div>
</div></div></section>
<section class="sec alt">${layer('grain')}<div class="wrap"><h2>Wherever metal melts</h2><p class="sub">From large steel plants to the heat-treatment shop down the road.</p><div class="grid3 ind" data-carousel>
<div class="feat">${ICON.factory}<h3>Steel plants</h3><p>Induction furnace lining, coil coat and castables for steel melting shops.</p></div>
<div class="feat">${ICON.crucible}<h3>Iron and steel foundries</h3><p>Ramming mass for melting furnaces and carbon raisers for the melt.</p></div>
<div class="feat">${ICON.rolls}<h3>Rolling mills</h3><p>Castables for reheating furnaces, ladles and tundishes.</p></div>
<div class="feat">${ICON.ingot}<h3>Non-ferrous metals</h3><p>Castables for aluminium and copper melting furnaces.</p></div>
<div class="feat">${ICON.anvil}<h3>Forging units</h3><p>Refractory castables for forge furnace linings and repair.</p></div>
<div class="feat">${ICON.thermo}<h3>Heat-treatment units</h3><p>High temperature, high strength products for batch and continuous furnaces.</p></div></div>
<p class="center"><a href="industries/">More about applications &rarr;</a></p></div></section>
${productExplorer(R)}
<section class="sec alt order">${layer('coil')}<div class="wrap"><h2>From your WhatsApp to your plant gate</h2><p class="sub">Four steps. We reply the same working day.</p><ol class="flow">
<li><span class="fl-ic">${ICON.box}</span><b>Choose your material</b><span>Ramming mass, castables or carbon additives. See grades and pack sizes in the catalogue.</span><p class="fl-a"><a href="products/">Products &rarr;</a></p></li>
<li><a class="fl-ic fl-wa" data-track="whatsapp" href="https://wa.me/${CO.wa}?text=${encodeURIComponent('Hello Balaji Udyog, I need a quote for ')}" rel="noopener" aria-label="Send your requirement on WhatsApp" title="Send on WhatsApp">${ICON.wa}</a><b>Share your requirement</b><span>Tell us the product, quantity and delivery city by form, WhatsApp or phone.</span><p class="fl-a"><a href="#quote-band">Enquire &rarr;</a></p></li>
<li><span class="fl-ic">${ICON.check}</span><b>Confirm your order</b><span>We reply the same working day with price, pack and dispatch date. Confirm and we book your order.</span><p class="fl-a"><a data-track="call" href="tel:${CO.phoneTel}">Call ${CO.phone}</a></p></li>
<li><span class="fl-ic">${ICON.truck}</span><b>Delivered to your plant</b><span>Dispatched from our Ludhiana warehouse. Same-day delivery in Punjab, pan-India delivery available.</span><p class="fl-a"><a data-track="whatsapp" href="https://wa.me/${CO.wa}?text=${encodeURIComponent('Hello Balaji Udyog, what is the delivery time to my city: ')}" rel="noopener">Ask delivery time &rarr;</a></p></li>
</ol></div></section>
${quoteBand(R)}`;
  return layout({ rel: '', depth: 0, title: 'Ramming Mass & Refractory Supplier in Ludhiana | Balaji Udyog', desc: 'Balaji Udyog, Ludhiana: silica and premix ramming mass, coil coat castables, CPC and graphite for steel plants and foundries. Since 1974. Get a quote.', body, ld: [orgLd()] });
}

const BASIS = { typ: 'Typical', min: 'Min.', max: 'Max.', '': '' };
const catId = (c) => c.toLowerCase().replace(/\W+/g, '-');
const waAsk = (text) => `https://wa.me/${CO.wa}?text=${encodeURIComponent(text)}`;
const badges = (p, t) => [t.brand ? `<span class="bdg bdg-brand">${ICON.shield} ${esc(t.brand.name)}</span>` : '', `<span class="bdg">${esc(t.origin)}</span>`, `<span class="bdg">${esc(t.form)}</span>`].join('');
const chemTable = (rows) => `<table class="tds"><thead><tr><th scope="col">Parameter</th><th scope="col">Value</th><th scope="col">Basis</th></tr></thead><tbody>${rows.map(([k, v, b]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td><td>${BASIS[b] || ''}</td></tr>`).join('')}</tbody></table>`;
const gradeTable = (g) => `<div class="tds-scroll"><table class="tds tds-grades"><thead><tr>${g.head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${g.rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

function products() {
  const R = '../';
  const cats = [...new Set(PRODUCTS.map(p => p.cat))];
  const card = (p) => { const t = TECH[p.slug]; return `<article class="cc">
<a class="cc-img" href="${R}products/${p.slug}/">${p.img ? `<img loading="lazy" width="400" height="300" src="${R}assets/img/${p.img}" alt="${esc(p.name)} pack">` : `<span class="px-ph">${ICON.fire}</span>`}</a>
<div class="cc-b"><p class="cc-code">${t.code}</p><h3><a href="${R}products/${p.slug}/">${esc(p.name)}</a></h3><div class="bdgs">${badges(p, t)}</div>
<dl class="cc-stats">${t.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<div class="cc-a"><a class="btn" href="${R}products/${p.slug}/">View datasheet</a><a class="btn-link" href="?product=${encodeURIComponent(p.name)}#quote-band">Get quote &rarr;</a></div></div></article>`; };
  const pick = (t, re) => { const r = [...t.phys, ...t.pack].find(([k]) => re.test(k)); return r ? r[1] : ''; };
  const chemShort = (t) => t.chem.filter(r => /%/.test(r[1])).slice(0, 2).map(([k, v, b]) => `${k.replace(/\s*\(.*?\)/, '')} ${b === 'min' ? '≥ ' : b === 'max' ? '≤ ' : ''}${v}`).join('<br>');
  const glance = `<div class="tds-scroll"><table class="tds glance"><thead><tr><th scope="col">Product</th><th scope="col">Key chemistry</th><th scope="col">Size</th><th scope="col">Service temp.</th><th scope="col">Pack</th><th scope="col">Brand / origin</th></tr></thead><tbody>${PRODUCTS.map(p => { const t = TECH[p.slug]; return `<tr><th scope="row"><a href="${R}products/${p.slug}/">${esc(p.name)}</a><small>${esc(p.cat)}</small></th><td>${chemShort(t)}</td><td>${esc((pick(t, /^(grain size|size)/i) || '—').replace(/\s*\(.*?\)|;.*$/g, ''))}</td><td>${esc((pick(t, /temperature/i) || (t.grades && t.grades.head.includes('Max. service') ? t.grades.rows.map(r => r[2]).join(' / ') : '') || '—'))}</td><td>${esc((pick(t, /^packing/i) || '—').replace(/\s*\(.*$/, ''))}</td><td>${t.brand ? esc(t.brand.name) : 'Balaji Udyog'}<br><small>${esc(t.origin)}</small></td></tr>`; }).join('')}</tbody></table></div>`;
  const body = `<section class="ph-head cat-head"><div class="wrap"><nav class="bc" aria-label="Breadcrumb"><a href="${R}">Home</a> / Products</nav>
<p class="eyebrow">Product catalogue</p><h1 class="cat-h1">Refractory and Carbon Materials for Steel Plants and Foundries</h1>
<div class="cat-top"><div><p class="lead">Chemistry, physical properties, pack and brand for every material we supply. Datasheets and test certificates on request.</p></div>
<div class="cat-cta"><a class="btn btn-lg" data-track="catalogue" href="${R}assets/Balaji-Udyog-Catalogue.pdf" download>${ICON.doc} Download PDF catalogue</a><a class="btn-link" data-track="whatsapp" href="${waAsk('Hello Balaji Udyog, please share the technical data sheet for: ')}" rel="noopener">Request a datasheet on WhatsApp &rarr;</a></div></div>
<ul class="trust">
<li>${ICON.shield}<span><b>Orient Ceratech</b>Official channel since 2019</span></li>
<li>${ICON.doc}<span><b>Batch test certificate</b>With every order</span></li>
<li>${ICON.check}<span><b>GST registered</b>Business since ${CO.since}</span></li>
<li>${ICON.factory}<span><b>Made in India</b>Ramming mass and castables</span></li></ul></div></section>
<nav class="cat-nav" aria-label="Product categories"><div class="wrap">${cats.map(c => `<a href="#${catId(c)}">${esc(c)}</a>`).join('')}<a href="#ancillary">Ancillary</a><a href="#glance">Compare specs</a><a href="#documents">Documents</a></div></nav>
${cats.map((c, i) => `<section class="sec cat-sec${i % 2 ? ' alt' : ''}" id="${catId(c)}"><div class="wrap"><h2>${esc(c)}</h2><div class="cc-grid">${PRODUCTS.filter(p => p.cat === c).map(card).join('')}</div></div></section>`).join('')}
<section class="sec" id="ancillary"><div class="wrap"><h2>Ancillary materials</h2><p class="sub">Supplied alongside our main range. Ask in the quote form.</p><div class="anc">${ANCILLARY.map(a => `<article class="anc-c"><h3>${esc(a.name)}</h3><p>${esc(a.use)}</p><dl>${a.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></article>`).join('')}
<article class="anc-c anc-more"><h3>Also on request</h3><ul>${['Fire bricks', 'Industrial refractory components'].map(x => `<li>${ICON.check} ${x}</li>`).join('')}</ul><a class="btn-link" href="#quote-band">Ask for a price &rarr;</a></article></div></div></section>
<section class="sec alt" id="glance"><div class="wrap"><h2>Specifications at a glance</h2><p class="sub">Typical values. Open a product for the full datasheet.</p>${glance}</div></section>
<section class="sec" id="documents"><div class="wrap"><h2>Quality and documents</h2><p class="sub">Ask for any document before you order. We share it on WhatsApp or email.</p><div class="docs">${DOCS.map(([n, d]) => `<a class="doc" data-track="whatsapp" href="${waAsk('Hello Balaji Udyog, please share the ' + n + ' for: ')}" rel="noopener">${ICON.doc}<span><b>${n}</b>${d}</span><em>Request &rarr;</em></a>`).join('')}</div>
<p class="note tds-note">Values are typical and come from supplier data. Each batch is tested; the batch certificate is the reference for your order.</p></div></section>${quoteBand(R)}`;
  return layout({ rel: 'products/', depth: 1, title: 'Product Catalogue: Ramming Mass, Castables, CPC | Balaji Udyog', desc: 'Technical catalogue: silica and premix ramming mass, Orient Ceratech Coilcoat and Ashheat castables, CPC and graphite. Chemistry, sizes, packs. Ludhiana.', body, ld: [crumbLd([['Home', ''], ['Products', 'products/']])] });
}

function productPage(p) {
  const R = '../../';
  const t = TECH[p.slug];
  const rel = PRODUCTS.filter(x => p.related.includes(x.slug));
  const quoteHref = `?product=${encodeURIComponent(p.name)}#quote-band`;
  const body = `<section class="ph-head pd-head"><div class="wrap"><nav class="bc" aria-label="Breadcrumb"><a href="${R}">Home</a> / <a href="${R}products/">Products</a> / ${esc(p.name)}</nav>
<div class="pd-top"><div class="pd-info"><p class="eyebrow">${esc(p.cat)} &middot; ${t.code}</p><h1>${esc(p.name)}</h1><div class="bdgs">${badges(p, t)}</div><p class="lead">${esc(p.lead)}</p>
<div class="cta"><a class="btn btn-lg" href="${quoteHref}">Get a quote</a><a class="btn-link" data-track="whatsapp" href="${waAsk('Hello Balaji Udyog, please share the TDS for ' + p.name + '.')}" rel="noopener">${ICON.wa} Request datasheet</a></div></div>
<div class="pd-media">${p.img ? `<img width="800" height="600" src="${R}assets/img/${p.img}" alt="${esc(p.name)} pack by Balaji Udyog">` : `<span class="px-ph">${ICON.fire}</span>`}</div></div>
<dl class="pd-stats">${t.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></section>
<section class="sec"><div class="wrap pd-grid"><div class="pd-main">
${t.grades ? `<h2>Grades</h2>${gradeTable(t.grades)}` : ''}
<h2>Chemical composition</h2>${chemTable(t.chem)}
<h2>Physical properties</h2>${chemTable(t.phys)}
<h2>Packing and storage</h2>${chemTable(t.pack)}
<p class="note tds-note">Values are typical and come from supplier data. Each batch is tested; the batch test certificate is the reference for your order. Ask for the current TDS before use.</p></div>
<aside class="pd-side"><div class="pd-box"><h3>Applications</h3><ul class="ticks">${t.apps.map(u => `<li>${ICON.check} ${esc(u)}</li>`).join('')}</ul></div>
${t.brand ? `<div class="pd-box pd-brand"><h3>Brand</h3><p><b>${esc(t.brand.name)}</b></p><p>${esc(t.brand.note)}</p></div>` : ''}
<div class="pd-box"><h3>Documents</h3><ul class="pd-docs">${DOCS.filter(d => t.brand || !/authorisation/i.test(d[0])).map(([n]) => `<li><a data-track="whatsapp" href="${waAsk('Hello Balaji Udyog, please share the ' + n + ' for ' + p.name + '.')}" rel="noopener">${ICON.doc} ${n}</a></li>`).join('')}</ul><p class="note">Shared on WhatsApp or email.</p></div>
<div class="pd-box pd-help"><h3>Need help choosing?</h3><p>Tell us your furnace and metal. We suggest the grade.</p><a class="btn" data-track="call" href="tel:${CO.phoneTel}">${ICON.phone} ${CO.phone}</a></div></aside></div></section>
<section class="sec alt"><div class="wrap"><h2>Questions buyers ask</h2>${p.faqs.map(f => `<details><summary>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join('')}</div></section>
<section class="sec"><div class="wrap"><h2>Related products</h2><div class="cc-grid">${rel.map(x => { const tx = TECH[x.slug]; return `<article class="cc cc-sm"><div class="cc-b"><p class="cc-code">${tx.code}</p><h3><a href="${R}products/${x.slug}/">${esc(x.name)}</a></h3><dl class="cc-stats">${tx.stats.slice(0, 2).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><a class="btn-link" href="${R}products/${x.slug}/">View datasheet &rarr;</a></div></article>`; }).join('')}</div>
<p>Read: <a href="${R}blog/how-to-choose-ramming-mass-for-induction-furnace/">How to choose ramming mass for an induction furnace</a></p></div></section>${quoteBand(R)}`;
  const props = [...t.chem, ...t.phys].filter(r => r[1]).map(([k, v, b]) => ({ '@type': 'PropertyValue', name: k.replace(/<[^>]+>/g, ''), value: (BASIS[b] ? BASIS[b] + ' ' : '') + v }));
  const ld = [crumbLd([['Home', ''], ['Products', 'products/'], [p.name, `products/${p.slug}/`]]),
    { '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: t.code, description: p.desc, category: p.cat, image: SITE_URL + '/assets/img/' + (p.img || 'furnace.webp'), brand: { '@type': 'Brand', name: t.brand ? t.brand.name : 'Balaji Udyog' }, countryOfOrigin: t.origin === 'Made in India' ? 'IN' : undefined, additionalProperty: props, seller: { '@type': 'Organization', name: CO.name } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faqs.map(f => ({ '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } })) }];
  return layout({ rel: `products/${p.slug}/`, depth: 2, title: p.title + ' | Balaji Udyog', desc: p.desc, body, ld, og: p.img || 'furnace.webp' });
}

function about() {
  const R = '../';
  const body = `<section class="ph-head"><div class="wrap"><nav class="bc" aria-label="Breadcrumb"><a href="${R}">Home</a> / About</nav><h1>About Balaji Udyog</h1><p class="lead">50 years of dedication to quality for steel plants, foundries and metallurgical units.</p></div></section>
<section class="sec"><div class="wrap two"><div>
<h2>Our Story</h2>
<p>The business was founded in ${CO.since} in Ludhiana by <strong>${CO.founder}</strong> under the name <em>Punjab Engineering Products</em>. For decades we served industries that need high temperature, high strength and high precision materials.</p>
<p>In 2019 we became the official channel of <strong>Orient Ceratech Limited</strong> (an Ashapura Group company), bringing their Ashheat castable range to customers in Punjab and North India.</p>
<p>In 2023 the firm was renamed <strong>Balaji Udyog</strong> and in 2024 we expanded into imported carbon raisers and graphite lumps, completing our range for steel plants and foundries.</p>
<p>Today, with ${CO.customers} customers and ${new Date().getFullYear() - CO.since}+ years behind us, we deliver ramming mass, castables, carbon additives, fire bricks and industrial refractory components to plants across India.</p>
<p>Find us on <a href="${CO.indiamart}" rel="noopener" target="_blank">IndiaMART</a> too.</p></div>
<div><img class="shot" loading="lazy" width="710" height="410" src="${R}assets/img/warehouse.webp" alt="Balaji Udyog warehouse in Ludhiana"><img class="shot" loading="lazy" width="400" height="400" src="${R}assets/img/stock.webp" alt="Stacked bags of material at Balaji Udyog"></div></div></section>
<section class="sec alt"><div class="wrap"><h2>Vision &amp; Mission</h2><div class="grid3">
<div class="feat"><h3>Vision</h3><p>${esc(CO.vision)}</p></div>
<div class="feat"><h3>Mission</h3><p>${esc(CO.mission)}</p></div>
<div class="feat"><h3>Values</h3><ul class="ticks">${CO.values.map(v=>`<li>${ICON.check} ${v}</li>`).join('')}</ul></div>
</div></div></section>
<section class="sec"><div class="wrap"><h2>Our partner</h2><div class="partner"><img loading="lazy" width="250" height="100" src="${R}assets/img/orient.webp" alt="Orient Ceratech Limited, an Ashapura Group company"><div><p><strong>Orient Ceratech Limited (Ashapura Group)</strong></p><p>Official channel since 2019 for the Ashheat and Coilcoat refractory castable range. Authorisation letter available on request.</p></div></div>
<div class="partner" style="margin-top:16px"><div><p><strong>Graphite India</strong></p><p>Partner brand for graphite products.</p></div></div></div></section>
<section class="sec alt"><div class="wrap two"><div><h2>Why buyers choose us</h2><ul class="ticks">
<li>${ICON.check} <strong>${CO.delivery}</strong></li>
<li>${ICON.check} Credit terms available for regular customers</li>
<li>${ICON.check} Technical support: plant visits and lining advice</li>
<li>${ICON.check} Test certificates available for all products</li>
</ul></div>
<div><h2>Visit or call</h2><address><strong>${CO.name}</strong><br>${esc(ADDR)}<br>${CO.hours}<br>${CO.contact}: <a data-track="call" href="tel:${CO.phoneTel}">${CO.phone}</a></address></div></div></section>${quoteBand(R)}`;
  return layout({ rel: 'about/', depth: 1, title: 'About Balaji Udyog | Since 1974, Ludhiana', desc: 'Balaji Udyog, founded in 1974 in Ludhiana. Official channel of Orient Ceratech (Ashapura Group). Ramming mass, castables and carbon additives.', body, ld: [crumbLd([['Home', ''], ['About', 'about/']])] });
}

function industries() {
  const R = '../';
  const apps = [
    ['Induction furnace lining', 'Silica and premix ramming mass for steel and iron melting furnaces.', 'silica-ramming-mass'],
    ['Induction furnace coil protection', 'Coilcoat and Ash Coilcoat to extend coil life and reduce cost per heat.', 'coilcoat'],
    ['Steel melting shops and rolling mills', 'High alumina refractory castables for extreme temperatures.', 'ashheat-castables'],
    ['Ladle and tundish lining', 'Refractory castables for ladle and tundish applications.', 'ashheat-castables'],
    ['Electric arc furnace', 'Refractory castables for EAF lining and repair.', 'ashheat-castables'],
    ['Reheating and heat-treatment furnaces', 'Castables for continuous and batch reheating furnaces.', 'ashheat-castables'],
    ['Non-ferrous melting (aluminium, copper)', 'Castables for non-ferrous melting applications.', 'ashheat-castables'],
    ['Forging units', 'Refractory castables for forge furnace linings.', 'ashheat-castables'],
    ['Carbon addition (steel and iron melting)', 'Calcined Petroleum Coke and graphite lumps to raise carbon in the melt.', 'calcined-petroleum-coke'],
  ];
  const body = `<section class="ph-head"><div class="wrap"><nav class="bc" aria-label="Breadcrumb"><a href="${R}">Home</a> / Industries</nav>
<h1>Materials for Steel Plants, Foundries and Metallurgical Units</h1>
<p class="lead">We supply to these industries from our warehouse in Ludhiana, Punjab.</p></div></section>
<section class="sec"><div class="wrap"><div class="grid3">${apps.map(a=>`<div class="feat"><h2>${a[0]}</h2><p>${a[1]}</p><a href="${R}products/${a[2]}/">See products &rarr;</a></div>`).join('')}</div></div></section>${quoteBand(R)}`;
  return layout({ rel: 'industries/', depth: 1, title: 'Refractory for Steel Plants & Foundries | Balaji Udyog', desc: 'Furnace lining, castables and carbon additives for steel plants, foundries and metallurgical units. Supplied from Ludhiana.', body, ld: [crumbLd([['Home', ''], ['Industries', 'industries/']])] });
}

function catalogue() {
  const R = '../';
  const body = `<section class="ph-head"><div class="wrap"><nav class="bc" aria-label="Breadcrumb"><a href="${R}">Home</a> / Catalogue</nav><h1>Download Our Catalogue</h1><p class="lead">Products, brands and contact details in one 4-page PDF.</p></div></section>
<section class="sec"><div class="wrap two"><div><a class="btn btn-lg" data-track="catalogue" href="${R}assets/Balaji-Udyog-Catalogue.pdf" download>Download PDF catalogue</a><p class="note">PDF, about 3 MB.</p><p>Want prices and data sheets too? Send an inquiry and we reply the same working day.</p></div><div class="card">${form('quote')}</div></div></section>`;
  return layout({ rel: 'catalogue/', depth: 1, title: 'Download Catalogue | Balaji Udyog', desc: 'Download the Balaji Udyog product catalogue: ramming mass, castables, CPC and graphite.', body, ld: [crumbLd([['Home', ''], ['Catalogue', 'catalogue/']])] });
}

function contact() {
  const R = '../';
  const body = `<section class="ph-head"><div class="wrap"><nav class="bc" aria-label="Breadcrumb"><a href="${R}">Home</a> / Contact</nav><h1>Contact Balaji Udyog, Ludhiana</h1></div></section>
<section class="sec"><div class="wrap two"><div><h2>Get in touch</h2>
<p>${CO.contact}</p>
<p><a class="btn" data-track="call" href="tel:${CO.phoneTel}">${ICON.phone} ${CO.phone}</a></p>
<p><a class="btn btn-wa" data-track="whatsapp" rel="noopener" href="https://wa.me/${CO.wa}?text=${encodeURIComponent('Hello Balaji Udyog, I need a quote for ')}">${ICON.wa} WhatsApp us</a></p>
<p>Office: <a href="tel:${CO.phone2Tel}">${CO.phone2}</a><br>Email: <a data-track="email" href="mailto:${CO.email}">${CO.email}</a></p>
<address><strong>${CO.name}</strong><br>${esc(ADDR)}</address>
<p><strong>Hours:</strong> ${CO.hours}</p>
<!-- TODO: add Google Maps embed link once owner shares it -->
<iframe class="map" loading="lazy" title="Balaji Udyog on map" src="https://www.google.com/maps?q=${encodeURIComponent('Phase 4 Focal Point Ludhiana 141010 Balaji Udyog')}&output=embed"></iframe></div>
<div class="card"><h2>Request a quote</h2>${form('quote')}</div></div></section>`;
  const ld = [crumbLd([['Home', ''], ['Contact', 'contact/']]), { '@context': 'https://schema.org', '@type': 'ContactPage', name: 'Contact Balaji Udyog', url: SITE_URL + '/contact/' }];
  return layout({ rel: 'contact/', depth: 1, title: 'Contact Balaji Udyog, Ludhiana | Get a Quote', desc: 'Call, WhatsApp or send an inquiry to Balaji Udyog, Phase-4 Focal Point, Ludhiana. Replies the same working day.', body, ld });
}

function blogIndex() {
  const R = '../';
  const body = `<section class="ph-head"><div class="wrap"><nav class="bc" aria-label="Breadcrumb"><a href="${R}">Home</a> / Blog</nav><h1>Blog: Furnace Lining and Carbon Raiser Guides</h1></div></section>
<section class="sec"><div class="wrap grid3">${POSTS.map(p => `<a class="pc" href="${p.slug}/"><div class="pc-b"><small>Guide</small><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p><span class="more">Read &rarr;</span></div></a>`).join('')}</div></section>`;
  return layout({ rel: 'blog/', depth: 1, title: 'Blog: Ramming Mass & Carbon Raiser Guides | Balaji Udyog', desc: 'Short guides on choosing ramming mass, premix vs plain silica, and CPC vs graphite.', body, noindex: true });
}
function blogPost(p) {
  const R = '../../';
  const body = `<section class="ph-head"><div class="wrap"><nav class="bc" aria-label="Breadcrumb"><a href="${R}">Home</a> / <a href="${R}blog/">Blog</a></nav><h1>${esc(p.title)}</h1><p class="draft">DRAFT for owner review. Remove this line and the noindex tag before publishing.</p></div></section>
<section class="sec"><div class="wrap prose">${p.body.join('')}<p><a class="btn" href="${R}contact/#quote">Ask for a quote</a></p></div></section>`;
  const ld = [crumbLd([['Home', ''], ['Blog', 'blog/'], [p.title, `blog/${p.slug}/`]]), { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.desc, author: { '@type': 'Organization', name: CO.name }, publisher: { '@type': 'Organization', name: CO.name } }];
  return layout({ rel: `blog/${p.slug}/`, depth: 2, title: p.title + ' | Balaji Udyog', desc: p.desc, body, ld, noindex: true });
}

function simple(rel, depth, title, h1, html, noindex = false) {
  const R = '../'.repeat(depth);
  return layout({ rel, depth, title, desc: title, noindex, body: `<section class="ph-head"><div class="wrap"><h1>${h1}</h1></div></section><section class="sec"><div class="wrap prose">${html}</div></section>` });
}

function lp(kind) {
  const R = '../../';
  const g = kind === 'google';
  const body = `<section class="hero"><div class="wrap hero-in"><div class="hero-t">
<p class="eyebrow">Ludhiana &middot; Since ${CO.since}</p>
<h1>${g ? 'Silica &amp; Premix Ramming Mass for Induction Furnaces' : 'Furnace Lining Material from a 50-Year-Old Ludhiana Supplier'}</h1>
<p class="lead">Ready-to-use 50 kg packs. Official Orient Ceratech channel for castables. Quote in one working day.</p>
<ul class="ticks"><li>${ICON.check} Serving steel plants and foundries since ${CO.since}</li><li>${ICON.check} Premix with boric acid, same mix every bag</li><li>${ICON.check} Data sheet on request</li></ul>
<p><a class="btn btn-lg" href="#quote">Get a Quote</a></p></div>
<div class="card" id="quote-card">${form('quote')}</div></div></section>
<section class="sec"><div class="wrap"><div class="grid3"><div class="feat">${ICON.shield}<h2>50 years</h2><p>In business since ${CO.since}.</p></div><div class="feat">${ICON.check}<h2>Official channel</h2><p>Orient Ceratech Limited (Ashapura Group).</p></div><div class="feat">${ICON.box}<h2>50 kg bags</h2><p>Easy to handle and store.</p></div></div></div></section>`;
  return layout({ rel: `lp/${kind}/`, depth: 2, title: g ? 'Ramming Mass Quote | Balaji Udyog Ludhiana' : 'Furnace Lining Supplier | Balaji Udyog', desc: 'Get a quote for ramming mass from Balaji Udyog, Ludhiana.', body, noindex: true, lp: true });
}

// ---------- BUILD ----------
fs.mkdirSync(OUT, { recursive: true });
buildDepth(OUT); // furnace-wall background layers (depth.mjs); must run before pages so depth.css gets a version hash
write('index.html', home());
write('products/index.html', products());
PRODUCTS.forEach(p => write(`products/${p.slug}/index.html`, productPage(p)));
write('about/index.html', about());
write('industries/index.html', industries());
write('catalogue/index.html', catalogue());
write('contact/index.html', contact());
write('blog/index.html', blogIndex());
POSTS.forEach(p => write(`blog/${p.slug}/index.html`, blogPost(p)));
write('lp/google/index.html', lp('google'));
write('lp/facebook/index.html', lp('facebook'));
write('thank-you/index.html', simple('thank-you/', 1, 'Thank you | Balaji Udyog', 'Thank you. We got your inquiry.', `<p>We will reply the same working day. For urgent needs call <a data-track="call" href="tel:${CO.phoneTel}">${CO.phone}</a>.</p><p><a class="btn" href="../">Back to home</a></p><script>window.dataLayer=window.dataLayer||[];dataLayer.push({event:'generate_lead'});</script>`, true));
write('privacy/index.html', simple('privacy/', 1, 'Privacy Policy | Balaji Udyog', 'Privacy Policy', `<p>${CO.name} collects the details you type in our inquiry form (name, company, phone, email, product, message) only to reply to you. We do not sell your data.</p><p>We may use Google Analytics and Meta Pixel to count visits and measure ads. You can block cookies in your browser.</p><p>Contact: <a href="mailto:${CO.email}">${CO.email}</a>. <!-- TODO: owner/legal review --></p>`));
write('terms/index.html', simple('terms/', 1, 'Terms of Use | Balaji Udyog', 'Terms of Use', `<p>Content on this site is for information. Product data is typical and can change. Final specification, price and terms are in our written quote and invoice.</p><p><!-- TODO: owner/legal review --></p>`));
write('404.html', layout({ rel: '404.html', depth: 0, root: SITE_URL + '/', title: 'Page not found | Balaji Udyog', desc: 'Page not found', noindex: true, body: `<section class="ph-head"><div class="wrap"><h1>Page not found</h1><p><a class="btn" href="${SITE_URL}/">Go to home page</a></p></div></section>` }));

// SEO files
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(sitemap)].map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /lp/\nSitemap: ${SITE_URL}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'CNAME.example'), '# Rename this file to CNAME and put your domain on one line, e.g.\nwww.balajiudyog.org\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log('Built', sitemap.length, 'indexable pages to', OUT, 'SITE_URL =', SITE_URL);
