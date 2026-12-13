// Builds the Quiet pack: badge PNGs, Nuvio JSON (list + player) and the AIOStreams formatter.
// Run: node quiet/build.mjs  (needs Playwright + Chromium)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const DIR = new URL('.', import.meta.url).pathname;
const BASE = 'https://raw.githubusercontent.com/codyt98/nuvio-badges/main/quiet/badges/';

// group id, name, border colour (ARGB, soft)
const GROUPS = [
  ['st', 'Status', '#80FFD54F'], ['res', 'Resolution', '#8090CAF9'], ['src', 'Source', '#80B0BEC5'],
  ['vis', 'Picture', '#80CE93D8'], ['aud', 'Audio', '#8080DEEA'], ['ch', 'Channels', '#8080CBC4'],
  ['enc', 'Codec', '#80A5D6A7'], ['lang', 'Audio language', '#80FFAB91'], ['sub', 'Subtitles', '#80F48FB1'],
];

// id, group, name, AIOStreams condition, player regex ('' = list only), art {i: icon, m: main, s: [stack], f: flag}
const B = [
  ['instant','st','INSTANT',"service.cached::istrue",'',{i:'bolt',m:'INSTANT'}],
  ['download','st','DOWNLOAD',"service.cached::isfalse",'',{i:'download',m:'DOWNLOAD'}],
  ['p2p','st','P2P',"stream.type::in('p2p')",'',{i:'magnet',m:'P2P'}],
  ['library','st','LIBRARY',"stream.library::istrue",'',{i:'cloud',m:'LIBRARY'}],
  ['pack','st','SEASON PACK',"stream.seasonPack::istrue",'',{i:'layers',m:'SEASON',s:['PACK','']}],
  ['4k','res','4K',"stream.resolution::in('2160p')",'(?i)\\b(2160p|4K)\\b',{m:'4K',s:['ULTRA','HD']}],
  ['2k','res','2K',"stream.resolution::in('1440p')",'(?i)\\b(1440p|2K)\\b',{m:'2K',s:['QUAD','HD']}],
  ['1080p','res','1080P',"stream.resolution::in('1080p')",'(?i)\\b1080[pi]\\b',{m:'1080',s:['FULL','HD']}],
  ['720p','res','720P',"stream.resolution::in('720p')",'(?i)\\b720p\\b',{m:'720',s:['HD','']}],
  ['sd','res','SD',"stream.resolution::in('576p','480p','360p','240p','144p')",'(?i)\\b(576p|480p|360p)\\b',{m:'SD',s:['STD','DEF']}],
  ['remux','src','REMUX',"stream.quality::in('BluRay REMUX')",'',{i:'disc',m:'REMUX'}],
  ['bluray','src','BLU-RAY',"stream.quality::in('BluRay')",'',{i:'disc',m:'BLU-RAY'}],
  ['webdl','src','WEB-DL',"stream.quality::in('WEB-DL')",'',{i:'clouddown',m:'WEB-DL'}],
  ['webrip','src','WEBRIP',"stream.quality::in('WEBRip')",'',{i:'clouddown',m:'WEBRIP'}],
  ['hdrip','src','HDRIP',"stream.quality::in('HDRip','HC HD-Rip')",'',{i:'film',m:'HDRIP'}],
  ['dvd','src','DVD',"stream.quality::in('DVD REMUX','DVDRip')",'',{i:'disc',m:'DVD'}],
  ['hdtv','src','HDTV',"stream.quality::in('HDTV')",'',{i:'tv',m:'HDTV'}],
  ['cam','src','CAM',"stream.quality::in('CAM','TS','TC','SCR')",'',{i:'camera',m:'CAM'}],
  ['dv','vis','DOLBY VISION',"stream.visualTags::in('DV','HDR+DV','DV Only')",'(?i)\\b(DV|DoVi|Dolby[ .-]?Vision)\\b',{i:'sun',m:'DV',s:['DOLBY','VISION']}],
  ['hdr10plus','vis','HDR10+',"stream.visualTags::in('HDR10+')",'(?i)\\bHDR10(\\+|Plus\\b|P\\b)',{i:'sun',m:'HDR',s:['10','PLUS']}],
  ['hdr10','vis','HDR10',"stream.visualTags::in('HDR10')",'(?i)\\bHDR10\\b(?!\\+)',{i:'sun',m:'HDR',s:['10','']}],
  ['hdr','vis','HDR',"stream.visualTags::in('HDR','HDR Only')",'(?i)\\bHDR\\b(?![-. ]?10)',{i:'sun',m:'HDR'}],
  ['hlg','vis','HLG',"stream.visualTags::in('HLG')",'(?i)\\bHLG\\b',{i:'sun',m:'HLG'}],
  ['10bit','vis','10-BIT',"stream.visualTags::in('10bit')",'(?i)\\b10[- ]?bit\\b',{m:'10',s:['BIT','COLOUR']}],
  ['sdr','vis','SDR',"stream.visualTags::in('SDR')",'(?i)\\bSDR\\b',{m:'SDR'}],
  ['3d','vis','3D',"stream.visualTags::in('3D','H-OU','H-SBS')",'',{i:'glasses',m:'3D'}],
  ['imax','vis','IMAX',"stream.visualTags::in('IMAX')",'(?i)\\bIMAX\\b',{m:'IMAX'}],
  ['ai','vis','AI UPSCALE',"stream.visualTags::in('AI','Upscaled')",'',{i:'sparkle',m:'AI',s:['UP','SCALED']}],
  ['atmos','aud','ATMOS',"stream.audioTags::in('Atmos')",'(?i)\\bAtmos\\b',{i:'arcs',m:'ATMOS'}],
  ['truehd','aud','TRUEHD',"stream.audioTags::in('TrueHD')",'(?i)\\bTrue[- .]?HD\\b',{i:'wave',m:'TRUEHD'}],
  ['dtsx','aud','DTS:X',"stream.audioTags::in('DTS:X')",'(?i)\\bDTS[-: .]?X\\b',{i:'wave',m:'DTS:X'}],
  ['dtshdma','aud','DTS-HD MA',"stream.audioTags::in('DTS-HD MA')",'(?i)\\bDTS[- .]?HD[- .]?MA\\b',{i:'wave',m:'DTS-HD',s:['MASTER','AUDIO']}],
  ['dtshd','aud','DTS-HD',"stream.audioTags::in('DTS-HD')",'(?i)\\bDTS[- .]?HD\\b(?![- .]?MA)',{i:'wave',m:'DTS-HD'}],
  ['dts','aud','DTS',"stream.audioTags::in('DTS','DTS-ES')",'(?i)\\bDTS\\b(?![-: .]?(HD|X)\\b)',{i:'wave',m:'DTS'}],
  ['ddplus','aud','DD+',"stream.audioTags::in('DD+')",'(?i)\\bDD\\+|\\bDDP|\\bE-?AC-?3\\b',{i:'wave',m:'DD+'}],
  ['dd','aud','DD',"stream.audioTags::in('DD')",'(?i)\\bDD\\b(?!\\+)|\\bAC-?3\\b',{i:'wave',m:'DD'}],
  ['aac','aud','AAC',"stream.audioTags::in('AAC')",'(?i)\\bAAC',{i:'wave',m:'AAC'}],
  ['flac','aud','FLAC',"stream.audioTags::in('FLAC')",'(?i)\\bFLAC\\b',{i:'wave',m:'FLAC'}],
  ['opus','aud','OPUS',"stream.audioTags::in('OPUS')",'(?i)\\bOpus\\b',{i:'wave',m:'OPUS'}],
  ['pcm','aud','PCM',"stream.audioTags::in('PCM')",'(?i)\\b(L?PCM)\\b',{i:'wave',m:'PCM'}],
  ['ch71','ch','7.1',"stream.audioChannels::in('7.1')",'(?<!\\d)(?<!\\d\\.)7[. ]1(?!\\d)(?!\\.\\d)(?!\\s?([GMKT]i?B|[MK]bps))',{i:'speakers',m:'7.1'}],
  ['ch61','ch','6.1',"stream.audioChannels::in('6.1')",'(?<!\\d)(?<!\\d\\.)6[. ]1(?!\\d)(?!\\.\\d)(?!\\s?([GMKT]i?B|[MK]bps))',{i:'speakers',m:'6.1'}],
  ['ch51','ch','5.1',"stream.audioChannels::in('5.1')",'(?<!\\d)(?<!\\d\\.)5[. ]1(?!\\d)(?!\\.\\d)(?!\\s?([GMKT]i?B|[MK]bps))',{i:'speakers',m:'5.1'}],
  ['ch20','ch','STEREO',"stream.audioChannels::in('2.0')",'(?i)\\b(2[. ]0|stereo)\\b(?!\\s?([GMKT]i?B|[MK]bps))',{i:'speakers',m:'2.0',s:['STEREO','']}],
  ['av1','enc','AV1',"stream.encode::in('AV1')",'(?i)\\bAV1\\b',{i:'chip',m:'AV1'}],
  ['hevc','enc','HEVC',"stream.encode::in('HEVC')",'(?i)\\b(HEVC|[xh][ .]?265)\\b',{i:'chip',m:'HEVC',s:['H.265','']}],
  ['avc','enc','AVC',"stream.encode::in('AVC')",'(?i)\\b(AVC|[xh][ .]?264)\\b',{i:'chip',m:'AVC',s:['H.264','']}],
  ['legacy','enc','LEGACY CODEC',"stream.encode::in('VC-1','XviD','DivX','MPEG-4')",'',{i:'chip',m:'LEGACY'}],
  ['en','lang','EN',"stream.languages::in('English')",'(?i)\\b(eng|English)\\b',{f:'🇬🇧',m:'EN'}],
  ['es','lang','ES',"stream.languages::in('Spanish','Latino')",'(?i)\\b(spa|Spanish|Español|Latino)\\b',{f:'🇪🇸',m:'ES'}],
  ['fr','lang','FR',"stream.languages::in('French')",'(?i)\\b(fre|fra|French|Français)\\b',{f:'🇫🇷',m:'FR'}],
  ['de','lang','DE',"stream.languages::in('German')",'(?i)\\b(ger|deu|German|Deutsch)\\b',{f:'🇩🇪',m:'DE'}],
  ['it','lang','IT',"stream.languages::in('Italian')",'(?i)\\b(ita|Italian|Italiano)\\b',{f:'🇮🇹',m:'IT'}],
  ['pt','lang','PT',"stream.languages::in('Portuguese','Portuguese (Brazil)')",'(?i)\\b(por|Portuguese|Português)\\b',{f:'🇵🇹',m:'PT'}],
  ['ja','lang','JA',"stream.languages::in('Japanese')",'(?i)\\b(jpn|Japanese)\\b',{f:'🇯🇵',m:'JA'}],
  ['ko','lang','KO',"stream.languages::in('Korean')",'(?i)\\b(kor|Korean)\\b',{f:'🇰🇷',m:'KO'}],
  ['hi','lang','HI',"stream.languages::in('Hindi')",'(?i)\\b(hin|Hindi)\\b',{f:'🇮🇳',m:'HI'}],
  ['multi','lang','MULTI AUDIO',"stream.languages::in('Multi','Dual Audio')::or::stream.languages::length::>1",'',{i:'globe',m:'MULTI'}],
  ['ensub','sub','EN SUBS',"stream.subtitles::in('English')",'',{i:'cc',m:'EN',s:['SUBS','']}],
  ['subs','sub','SUBS',"stream.subbed::istrue",'',{i:'cc',m:'SUBS'}],
  ['dub','sub','DUBBED',"stream.dubbed::istrue::or::stream.languages::in('Dubbed')",'',{i:'mic',m:'DUB'}],
];

// Hidden marker: U+2063, six bits as U+200B (0) / U+200C (1), then U+2064. Invisible in Nuvio.
const marker = n => '⁣' + n.toString(2).padStart(6, '0').replace(/0/g, '​').replace(/1/g, '‌') + '⁤';
const esc = s => [...s].map(c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')).join('');

// --- formatter
const markers = B.map(([, , , cond], i) => `{${cond}["${marker(i + 1)}"||""]}`).join('');
// Title: stream type, service + cache state, resolution and source as text, seeders when not cached.
const name = `{stream.type::in('debrid')["🔗 "||""]}{stream.type::in('p2p')["🧲 P2P"||""]}{stream.type::in('usenet','stremio-usenet')["📰 "||""]}{stream.type::in('http')["🌐 "||""]}{?{service.shortName}?}{service.cached::istrue[" ⚡"||""]}{service.cached::isfalse[" ⏳"||""]}{service.shortName::exists::or::stream.type::in('p2p')["{stream.resolution::in('2160p','1440p','1080p','720p','576p','480p','360p','240p','144p')::or::stream.quality::in('BluRay REMUX','BluRay','WEB-DL','WEBRip','HDRip','HC HD-Rip','DVD REMUX','DVDRip','HDTV','CAM','TS','TC','SCR')["  ·  "||""]}"||""]}{stream.resolution::exists::and::stream.resolution::in('Unknown')::isfalse["{stream.resolution::replace('2160p','4K')::replace('1440p','2K')}"||""]}{stream.quality::exists::and::stream.quality::in('Unknown')::isfalse[" {stream.quality::replace('BluRay REMUX','Remux')::replace('BluRay','Blu-ray')::replace('HC HD-Rip','HDRip')::replace('DVD REMUX','DVD Remux')}"||""]}{stream.type::in('p2p')::and::stream.seeders::>0["  🌱 {stream.seeders}"||""]}{service.cached::isfalse::and::stream.seeders::>0["  🌱 {stream.seeders}"||""]}${markers}`;
// Description (layout inspired by Kanso): warnings, file, size/bitrate/age, source, message.
const description = `{stream.upscaled::istrue["🔼 Upscaled  "||""]}{stream.visualTags::in('SDR')::and::stream.visualTags::in('DV','HDR','HDR10','HDR10+','HLG')["⚠️ HDR/SDR conflict"||""]}
{?📦 {stream.container::upper}?}{stream.container::exists::and::stream.releaseGroup::exists["  ·  "||""]}{?👥 {stream.releaseGroup}?}
{stream.size::>0["💾 {stream.size::sbytes}"||""]}{stream.folderSize::neq::stream.size::and::stream.seasonPack::istrue::and::stream.folderSize::>0[" / {stream.folderSize::sbytes}"||""]}{stream.bitrate::>0["{stream.size::>0["  ·  "||""]}📶 {stream.bitrate::sbitrate}"||""]}{stream.age::exists["{stream.size::>0::or::stream.bitrate::>0["  ·  "||""]}🕐 {stream.age}"||""]}
{?🧩 {addon.name::truncate(16)}?}{?  ·  🔍 {stream.indexer::truncate(18)}?}{stream.private::istrue[" 🔐"||""]}{stream.freeleech::istrue[" 🆓"||""]}{stream.proxied::istrue[" 🛡️"||""]}
{?💬 {stream.message}?}`;
writeFileSync(DIR + 'formatter-name.txt', name + '\n');
writeFileSync(DIR + 'formatter-description.txt', description + '\n');

// --- Nuvio JSON
const groups = GROUPS.map(([id, name, color]) => ({ id, name, color: '#C9CDD3', isExpanded: true }));
const filter = (id, g, nm, pattern) => ({ id: 'quiet-' + id, groupId: g, name: nm, pattern, imageURL: BASE + id + '.png?v=2',
  isEnabled: true, tagColor: '', tagStyle: '', textColor: '', borderColor: '' });
writeFileSync(DIR + 'quiet.json', JSON.stringify({ name: 'Quiet', groups,
  filters: B.map(([id, g, nm], i) => filter(id, g, nm, marker(i + 1))) }, null, 2));
writeFileSync(DIR + 'quiet-player.json', JSON.stringify({ name: 'Quiet Player', groups,
  filters: B.filter(b => b[4]).map(([id, g, nm, , p]) => filter(id, g, nm, p)) }, null, 2));
writeFileSync(DIR + 'markers.json', JSON.stringify(Object.fromEntries(B.map((b, i) => [b[0], esc(marker(i + 1))])), null, 1));

// --- art
const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  bolt: `<path ${S} d="M13 2 4 14h7l-1 8 9-12h-7z"/>`,
  download: `<path ${S} d="M12 3v12m-5-5 5 5 5-5M5 21h14"/>`,
  magnet: `<path ${S} d="M6 3v8a6 6 0 0 0 12 0V3M6 7h4M14 7h4"/>`,
  cloud: `<path ${S} d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>`,
  clouddown: `<path ${S} d="M7 17a5 5 0 1 1 1-9.9A6 6 0 0 1 19 9a4 4 0 0 1 0 8M12 11v10m-3-3 3 3 3-3"/>`,
  layers: `<path ${S} d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>`,
  disc: `<circle ${S} cx="12" cy="12" r="9"/><circle ${S} cx="12" cy="12" r="2.5"/>`,
  film: `<rect ${S} x="3" y="4" width="18" height="16" rx="2"/><path ${S} d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>`,
  tv: `<rect ${S} x="3" y="6" width="18" height="13" rx="2"/><path ${S} d="m8 2 4 4 4-4"/>`,
  camera: `<rect ${S} x="2" y="7" width="14" height="11" rx="2"/><path ${S} d="m16 11 6-3v9l-6-3"/>`,
  sun: `<circle ${S} cx="12" cy="12" r="4"/><path ${S} d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>`,
  glasses: `<circle ${S} cx="6.5" cy="14" r="3.5"/><circle ${S} cx="17.5" cy="14" r="3.5"/><path ${S} d="M10 14h4M3 14 5 6M21 14l-2-8"/>`,
  sparkle: `<path ${S} d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4"/>`,
  arcs: `<circle cx="12" cy="18" r="2" fill="currentColor"/><path ${S} d="M7 14a7 7 0 0 1 10 0M4 10.5a11 11 0 0 1 16 0"/>`,
  wave: `<path ${S} d="M3 12h2M7 8v8M11 4v16M15 8v8M19 11v2"/>`,
  speakers: `<rect ${S} x="3" y="5" width="7" height="14" rx="1.5"/><rect ${S} x="14" y="5" width="7" height="14" rx="1.5"/><circle cx="6.5" cy="14" r="1.6" fill="currentColor"/><circle cx="17.5" cy="14" r="1.6" fill="currentColor"/>`,
  chip: `<rect ${S} x="6" y="6" width="12" height="12" rx="1.5"/><path ${S} d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>`,
  globe: `<circle ${S} cx="12" cy="12" r="9"/><path ${S} d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>`,
  cc: `<rect ${S} x="2" y="5" width="20" height="14" rx="3"/><path ${S} d="M10 10a2.5 2.5 0 1 0 0 4M17 10a2.5 2.5 0 1 0 0 4"/>`,
  mic: `<rect ${S} x="9" y="2" width="6" height="12" rx="3"/><path ${S} d="M5 11a7 7 0 0 0 14 0M12 18v4"/>`,
};
const HERO = new Set(['4k','remux','dv','hdr10plus','atmos']);
const DIM = new Set(['sd','720p','webrip','hdrip','dvd','hdtv','10bit','sdr','dd','aac','opus','pcm','ch51','ch20','ch61','avc','legacy','subs']);
const tier = id => HERO.has(id) ? 'hero' : DIM.has(id) ? 'dim' : 'std';
const css = `body{margin:0;background:transparent;padding:4px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px}
.b{height:32px;box-sizing:border-box;border-radius:7px;display:inline-flex;align-items:center;gap:5px;padding:0 10px;font-family:Inter,sans-serif;white-space:nowrap}
.std{background:linear-gradient(180deg,#24272D,#17191E);border:1.5px solid rgba(255,255,255,.17);color:#E8EAED;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
.dim{background:#15171B;border:1.5px solid rgba(255,255,255,.10);color:#959BA4}
.hero{background:linear-gradient(180deg,#F5F6F8,#C8CCD2);border:1.5px solid rgba(255,255,255,.6);color:#111318;box-shadow:inset 0 -1.5px 0 rgba(0,0,0,.18)}
.b svg{width:18px;height:18px;flex:none}
#b-instant svg{color:#F5B841}
.m{font-weight:800;font-size:17px;letter-spacing:.05em;line-height:1}
.s{display:flex;flex-direction:column;justify-content:center;font-weight:800;font-size:7.2px;letter-spacing:.14em;line-height:1.12;opacity:.75}
.f{font-family:'Noto Color Emoji';font-size:16px;line-height:1}`;
const art = ([id, , , , , a]) => `<div class="b ${tier(id)}" id="b-${id}">${a.f ? `<span class="f">${a.f}</span>` : ''}${a.i ? `<svg viewBox="0 0 24 24">${ICONS[a.i]}</svg>` : ''}<span class="m">${a.m}</span>${a.s ? `<span class="s">${a.s.filter(Boolean).map(t => `<span>${t}</span>`).join('')}</span>` : ''}</div>`;
mkdirSync(DIR + 'badges', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });
await page.setContent(`<html><head><style>${css}</style></head><body>${B.map(art).join('')}</body></html>`);
await page.evaluate(() => document.fonts.ready);
for (const b of B) await page.locator('#b-' + b[0]).screenshot({ path: DIR + 'badges/' + b[0] + '.png', omitBackground: true });
// preview: badges inside Nuvio-like bordered chips on a dark card
const chip = b => art(b);
const p2 = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 760, height: 100 } });
await p2.setContent(`<html><head><style>${css} body{background:#111317;padding:18px;width:720px;gap:8px}</style></head><body>${B.map(chip).join('')}</body></html>`);
await p2.evaluate(() => document.fonts.ready);
await p2.screenshot({ path: DIR + 'preview.png', fullPage: true });
await browser.close();
console.log('built', B.length, 'badges; name template', name.length, 'chars; description', description.length, 'chars');
