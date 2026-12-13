// Builds 10 minimalist badge + formatter sets. Run: node sets/build.mjs [setId]
// Every set uses the same hidden markers (lib.mjs), so any formatter works with any badge set.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { GROUPS, B, marker, ICONS } from './lib.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const DIR = new URL('.', import.meta.url).pathname;
const RAW = 'https://raw.githubusercontent.com/codyt98/nuvio-badges/main/sets/';

// ---------- formatter building blocks (AIOStreams template syntax)
const KR = `'2160p','1440p','1080p','720p','576p','480p','360p','240p','144p'`;
const KQ = `'BluRay REMUX','BluRay','WEB-DL','WEBRip','HDRip','HC HD-Rip','DVD REMUX','DVDRip','HDTV','CAM','TS','TC','SCR'`;
const KNOWN = `stream.resolution::in(${KR})::or::stream.quality::in(${KQ})`;
const RES = (sc) => `{stream.resolution::in(${KR})["{stream.resolution::replace('2160p','4K')::replace('1440p','2K')${sc ? '::smallcaps' : ''}}"||""]}`;
const QUALTXT = (sc) => `{stream.quality::replace('BluRay REMUX','Remux')::replace('BluRay','Blu-ray')::replace('HC HD-Rip','HDRip')::replace('DVD REMUX','DVD Remux')${sc ? '::smallcaps' : ''}}`;
const RESQ = (gap = ' ', sc = false) => `${RES(sc)}{stream.quality::in(${KQ})["{stream.resolution::in(${KR})["${gap}"||""]}${QUALTXT(sc)}"||""]}`;
const CACHE = (yes, no) => `{service.cached::istrue["${yes}"||""]}{service.cached::isfalse["${no}"||""]}`;
const SVC_COND = `service.shortName::exists::or::stream.type::in('p2p')`;
const SVC = (yes = ' ⚡', no = ' ⏳', p2p = 'P2P', sc = false) => `{?{service.shortName${sc ? '::smallcaps' : ''}}?}{stream.type::in('p2p')["${p2p}"||""]}${CACHE(yes, no)}`;
const SEEDS = (fmt) => `{stream.type::in('p2p')::and::stream.seeders::>0["${fmt}"||""]}{service.cached::isfalse::and::stream.seeders::>0["${fmt}"||""]}`;
const FALLBACK = `{${SVC_COND}::or::${KNOWN}[""||"{addon.name}"]}`;
// join items [cond, text] so separators only appear between items that exist
const join = (items, sep) => items.map(([c, t], i) => i === 0 ? `{${c}["${t}"||""]}`
  : `{${c}["{${items.slice(0, i).map(x => x[0]).join('::or::')}["${sep}"||""]}${t}"||""]}`).join('');
const F = (sc = false, s = x => x) => ({
  size: ['stream.size::>0', s('{stream.size::sbytes}', 'size')],
  rate: ['stream.bitrate::>0', s('{stream.bitrate::sbitrate}', 'rate')],
  group: ['stream.releaseGroup::exists', s(`{stream.releaseGroup${sc ? '::smallcaps' : ''}}`, 'group')],
  age: ['stream.age::exists', s('{stream.age}', 'age')],
  cont: ['stream.container::exists', s('{stream.container::upper}', 'cont')],
  addon: ['addon.name::exists', s(`{addon.name::truncate(16)${sc ? '::smallcaps' : ''}}`, 'addon')],
  idx: ['stream.indexer::exists', s(`{stream.indexer::truncate(18)${sc ? '::smallcaps' : ''}}`, 'idx')],
});
const MSG = (pre) => `{?${pre}{stream.message}?}`;
const MARKERS = B.map(([, , , cond], i) => `{${cond}["${marker(i + 1)}"||""]}`).join('');

// ---------- the 10 sets: art style + formatter layout
const SETS = [
 { id: 'outline', title: 'Outline', layout: 'Pipe', note: 'Hairline white outlines, pipe-separated text.',
   css: { std: 'border:1.5px solid rgba(255,255,255,.55);color:#F2F3F5', dim: 'border:1.5px solid rgba(255,255,255,.22);color:#8E949C', hero: 'border:2px solid #FFFFFF;color:#FFFFFF' },
   fmt() { const f = F();
     return { name: join([[SVC_COND, SVC()], [KNOWN, RESQ()]], '  |  ') + SEEDS('  |  {stream.seeders} seeds') + FALLBACK,
       description: [join([f.size, f.rate, f.group], '  |  '), join([f.addon, f.idx, f.age], '  |  '), MSG('')].join('\n') }; } },
 { id: 'ink', title: 'Ink', layout: 'Ultra-minimal', note: 'No boxes at all, just text and icons. Shortest text.',
   css: { std: 'color:#EDEFF2;padding:0 4px', dim: 'color:#858B93;padding:0 4px', hero: 'color:#FFFFFF;padding:0 4px;text-shadow:0 0 6px rgba(255,255,255,.35)' },
   fmt() { const f = F();
     return { name: `{${KNOWN}["${RESQ()}"||"{addon.name}"]}${CACHE(' ⚡', '')}`, description: join([f.size, f.group], '  ·  ') }; } },
 { id: 'frost', title: 'Frost', layout: 'Dots', note: 'Frosted-glass pills, clean dot separators, no emoji.',
   css: { std: 'background:rgba(255,255,255,.09);border:1.5px solid rgba(255,255,255,.22);color:#F0F2F5;border-radius:9px', dim: 'background:rgba(255,255,255,.05);border:1.5px solid rgba(255,255,255,.12);color:#9AA0A8;border-radius:9px', hero: 'background:rgba(255,255,255,.24);border:1.5px solid rgba(255,255,255,.55);color:#FFFFFF;border-radius:9px' },
   fmt() { const f = F();
     return { name: join([[SVC_COND, SVC()], [KNOWN, RESQ()]], '  ·  ') + SEEDS('  ·  {stream.seeders} seeds') + FALLBACK,
       description: [join([f.cont, f.group, f.age], '  ·  '), join([f.size, f.rate], '  ·  '), join([f.addon, f.idx], '  ·  '), MSG('')].join('\n') }; } },
 { id: 'paper', title: 'Paper', layout: 'Labelled', note: 'Light off-white pills with dark text; labelled details.',
   css: { std: 'background:#F3F1EC;border:1.5px solid rgba(0,0,0,.10);color:#1E1F22', dim: 'background:#DAD7D0;border:1.5px solid rgba(0,0,0,.08);color:#5F6267', hero: 'background:#1E1F22;border:1.5px solid #F3F1EC;color:#F3F1EC' },
   fmt() { const lab = { size: 'Size', rate: 'Bitrate', group: 'Group', age: 'Age', addon: 'Source', idx: 'Indexer', cont: 'File' };
     const f = F(false, (t, k) => `${lab[k]} ${t}`);
     return { name: join([[KNOWN, RESQ()], [SVC_COND, SVC()]], '  —  ') + SEEDS('  —  {stream.seeders} seeds') + FALLBACK,
       description: [join([f.size, f.rate], '  ·  '), join([f.group, f.age], '  ·  '), join([f.addon, f.idx], '  ·  '), MSG('Note ')].join('\n') }; } },
 { id: 'slate', title: 'Slate', layout: 'Arrow', note: 'Muted blue-grey pills, arrow-led text.',
   css: { std: 'background:#1C2430;border:1.5px solid #34425A;color:#C9D3E0', dim: 'background:#151B24;border:1.5px solid #253042;color:#7D8899', hero: 'background:#C9D3E0;border:1.5px solid #E3EAF3;color:#121821' },
   fmt() { const f = F();
     return { name: `{${KNOWN}["› ${RESQ()}"||"› {addon.name}"]}{${SVC_COND}["   ${SVC()}"||""]}` + SEEDS('   ▴ {stream.seeders}'),
       description: [join([f.size, f.rate, f.age], '   ▸ ').replace(/^/, '{stream.size::>0::or::stream.bitrate::>0::or::stream.age::exists["▸ "||""]}'),
         join([f.group, f.addon, f.idx], '   ▸ ').replace(/^/, '{stream.releaseGroup::exists::or::addon.name::exists::or::stream.indexer::exists["▸ "||""]}'), MSG('▸ ')].join('\n') }; } },
 { id: 'smallcaps', title: 'Small Caps', layout: 'Small caps', note: 'Tight small-caps chips, small-caps text to match. No icons.',
   noIcons: true, font: 'font-size:13.5px;letter-spacing:.17em;font-weight:700',
   css: { std: 'background:#1A1C21;border:1.5px solid rgba(255,255,255,.13);color:#E4E6EA;border-radius:4px', dim: 'background:#16181C;border:1.5px solid rgba(255,255,255,.08);color:#80868E;border-radius:4px', hero: 'background:#2C2F37;border:1.5px solid rgba(255,255,255,.4);color:#FFFFFF;border-radius:4px' },
   fmt() { const f = F(true);
     return { name: join([[SVC_COND, SVC(' ✦', ' ✧', 'ᴘ2ᴘ', true)], [KNOWN, RESQ(' ', true)]], '  ·  ') + SEEDS('  ·  {stream.seeders} sᴇᴇᴅs') + FALLBACK,
       description: [join([f.size, f.rate, f.age], '  ·  '), join([f.group, f.addon, f.idx], '  ·  '), MSG('')].join('\n') }; } },
 { id: 'capsule', title: 'Capsule', layout: 'Emoji-light', note: 'Fully rounded graphite capsules with silver highlights.',
   css: { std: 'background:linear-gradient(180deg,#24272D,#17191E);border:1.5px solid rgba(255,255,255,.17);color:#E8EAED;border-radius:999px;padding:0 13px', dim: 'background:#15171B;border:1.5px solid rgba(255,255,255,.10);color:#959BA4;border-radius:999px;padding:0 13px', hero: 'background:linear-gradient(180deg,#F5F6F8,#C8CCD2);border:1.5px solid rgba(255,255,255,.6);color:#111318;border-radius:999px;padding:0 13px' },
   fmt() { const f = F(false, (t, k) => ({ size: '💾 ', rate: '📶 ', group: '👥 ', addon: '🧩 ', idx: '🔍 ', age: '🕐 ', cont: '📦 ' })[k] + t);
     return { name: join([[SVC_COND, SVC('', '', '🧲 P2P').replace('{?{service.shortName}?}', '{service.cached::istrue["⚡ "||""]}{service.cached::isfalse["⏳ "||""]}{?{service.shortName}?}').replace(CACHE('', ''), '')], [KNOWN, RESQ()]], '  ·  ') + SEEDS('  ·  🌱 {stream.seeders}') + FALLBACK,
       description: [join([f.size, f.rate], '  ·  '), join([f.group, f.addon], '  ·  '), MSG('💬 ')].join('\n') }; } },
 { id: 'underline', title: 'Underline', layout: 'Release', note: 'Text with a thin underline bar; shows the full release name.',
   css: { std: 'color:#ECEEF1;border-bottom:2px solid rgba(255,255,255,.35);border-radius:0;padding:0 3px', dim: 'color:#8A9098;border-bottom:2px solid rgba(255,255,255,.14);border-radius:0;padding:0 3px', hero: 'color:#FFFFFF;border-bottom:2.5px solid #FFFFFF;border-radius:0;padding:0 3px' },
   fmt() { const f = F();
     return { name: join([[KNOWN, RESQ()], [SVC_COND, SVC()]], '  ·  ') + SEEDS('  ·  {stream.seeders} seeds') + FALLBACK,
       description: ['{?{stream.filename}?}', join([f.size, f.addon, f.idx], '  ·  '), MSG('')].join('\n') }; } },
 { id: 'duotone', title: 'Duotone', layout: 'Bracket', note: 'Two-tone chips: a lighter icon block beside the label.',
   duotone: true,
   css: { std: 'background:#1B1D22;border:1.5px solid rgba(255,255,255,.15);color:#E8EAED;padding:0 10px 0 0', dim: 'background:#16181C;border:1.5px solid rgba(255,255,255,.09);color:#8F959D;padding:0 10px 0 0', hero: 'background:#E9EBEE;border:1.5px solid #FFFFFF;color:#111318;padding:0 10px 0 0' },
   fmt() { const f = F(false, t => `[${t}]`);
     return { name: `{${SVC_COND}["[${SVC('⚡', '⏳')}] "||""]}{${KNOWN}["${RESQ()}"||"{addon.name}"]}` + SEEDS(' [{stream.seeders} seeds]'),
       description: [join([f.cont, f.size, f.rate], ' '), join([f.group, f.addon, f.idx], ' '), MSG('')].join('\n') }; } },
 { id: 'gold', title: 'Midnight Gold', layout: 'Diamond', note: 'Black chips with soft gold text and gold highlights.',
   css: { std: 'background:#0E0E10;border:1.5px solid rgba(200,169,106,.38);color:#D8C49A', dim: 'background:#0E0E10;border:1.5px solid rgba(200,169,106,.16);color:#8C7E62', hero: 'background:linear-gradient(180deg,#DCC48F,#B39563);border:1.5px solid #E8D5A8;color:#141210' },
   fmt() { const f = F();
     return { name: `{${KNOWN}["◆ ${RESQ()}"||"◆ {addon.name}"]}{${SVC_COND}["  ·  ${SVC()}"||""]}` + SEEDS('  ·  {stream.seeders} seeds'),
       description: [join([f.size, f.rate, f.age], '  ◇  '), join([f.group, f.addon, f.idx], '  ◇  '), MSG('')].join('\n') }; } },
];

// ---------- art
const HERO = new Set(['4k', 'remux', 'dv', 'hdr10plus', 'atmos']);
const DIM = new Set(['sd', '720p', 'webrip', 'hdrip', 'dvd', 'hdtv', '10bit', 'sdr', 'dd', 'aac', 'opus', 'pcm', 'ch51', 'ch20', 'ch61', 'avc', 'legacy', 'subs']);
const tier = id => HERO.has(id) ? 'hero' : DIM.has(id) ? 'dim' : 'std';
const cssFor = (t) => `body{margin:0;background:transparent;padding:4px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px}
.b{height:32px;box-sizing:border-box;border-radius:7px;display:inline-flex;align-items:center;gap:5px;padding:0 10px;font-family:Inter,sans-serif;white-space:nowrap;overflow:hidden}
.std{${t.css.std}} .dim{${t.css.dim}} .hero{${t.css.hero}}
.b svg{width:18px;height:18px;flex:none} #b-instant svg{color:#F5B841}
.ic{display:inline-flex;align-items:center;gap:0}
${t.duotone ? '.ic{align-self:stretch;padding:0 7px;margin-right:2px;background:rgba(255,255,255,.12);border-right:1px solid rgba(255,255,255,.14)} .hero .ic{background:rgba(0,0,0,.10);border-right-color:rgba(0,0,0,.12)} .noic{padding-left:10px}' : ''}
.m{font-weight:800;font-size:17px;letter-spacing:.05em;line-height:1;${t.font || ''}}
.s{display:flex;flex-direction:column;justify-content:center;font-weight:800;font-size:7.2px;letter-spacing:.14em;line-height:1.12;opacity:.75}
.f{font-family:'Noto Color Emoji';font-size:16px;line-height:1}`;
const art = (t) => ([id, , nm, , , a]) => {
  const icon = t.noIcons && !a.f ? '' : `${a.f ? `<span class="f">${a.f}</span>` : ''}${a.i && !t.noIcons ? `<svg viewBox="0 0 24 24">${ICONS[a.i]}</svg>` : ''}`;
  const extra = a.s ? ` ${a.s.filter(Boolean).join(' ')}` : ''; const label = t.noIcons ? ((a.m + extra).length <= 11 ? a.m + extra : nm) : a.m;
  return `<div class="b ${tier(id)} ${icon ? '' : 'noic'}" id="b-${id}">${icon ? `<span class="ic">${icon}</span>` : ''}<span class="m">${label}</span>${!t.noIcons && a.s ? `<span class="s">${a.s.filter(Boolean).map(x => `<span>${x}</span>`).join('')}</span>` : ''}</div>`;
};

const only = process.argv[2];
const browser = await chromium.launch();
const summary = [];
for (const t of SETS.filter(s => !only || s.id === only)) {
  const D = DIR + t.id + '/';
  mkdirSync(D + 'badges', { recursive: true });
  const { name, description } = t.fmt();
  writeFileSync(D + 'formatter-name.txt', name + MARKERS + '\n');
  writeFileSync(D + 'formatter-description.txt', description + '\n');
  const groups = GROUPS.map(([id, n]) => ({ id, name: n, color: '#C9CDD3', isExpanded: true }));
  const filter = (id, g, nm, pattern) => ({ id: `${t.id}-${id}`, groupId: g, name: nm, pattern,
    imageURL: `${RAW}${t.id}/badges/${id}.png?v=1`, isEnabled: true });
  writeFileSync(D + `${t.id}.json`, JSON.stringify({ name: `${t.title} (Quiet markers)`, groups, filters: B.map(([id, g, nm], i) => filter(id, g, nm, marker(i + 1))) }, null, 2));
  writeFileSync(D + `${t.id}-player.json`, JSON.stringify({ name: `${t.title} Player`, groups, filters: B.filter(b => b[4]).map(([id, g, nm, , p]) => filter(id, g, nm, p)) }, null, 2));
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.setContent(`<html><head><style>${cssFor(t)}</style></head><body>${B.map(art(t)).join('')}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  let widest = 0;
  for (const b of B) { const el = page.locator('#b-' + b[0]); const box = await el.boundingBox(); widest = Math.max(widest, box.width / box.height);
    await el.screenshot({ path: D + 'badges/' + b[0] + '.png', omitBackground: true }); }
  await page.setViewportSize({ width: 760, height: 100 });
  await page.setContent(`<html><head><style>${cssFor(t)} body{background:#111317;padding:18px;width:720px}</style></head><body>${B.map(art(t)).join('')}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: D + 'preview.png', fullPage: true });
  await page.close();
  summary.push({ id: t.id, title: t.title, layout: t.layout, note: t.note, widest: +widest.toFixed(2), nameChars: [...(name + MARKERS)].length, descChars: [...description].length });
}
await browser.close();
writeFileSync(DIR + 'sets.json', JSON.stringify(SETS.map(s => ({ id: s.id, title: s.title, layout: s.layout, note: s.note })), null, 2));
console.table(summary);
