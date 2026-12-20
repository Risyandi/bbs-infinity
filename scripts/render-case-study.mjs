import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const caseStudyDir = path.join(root, 'docs', 'case-study');
const assetsDir = path.join(caseStudyDir, 'assets');
const contentPath = path.join(caseStudyDir, 'content.md');
const htmlPath = path.join(caseStudyDir, 'index.html');
const pdfPath = path.join(caseStudyDir, 'bbs-infinity-hackathon-case-study.pdf');
const renderOnly = process.argv.includes('--html-only');

mkdirSync(assetsDir, { recursive: true });
const sections = parseContent(readFileSync(contentPath, 'utf8'));
const totalPages = 14;

const pages = [
  page(1, 'Cover', cover()),
  page(2, 'Project overview', sectionPair('Overview') + sectionPair('What a BBS is', { compact: true })),
  page(3, 'Problem and audience', sectionPair('Problem') + sectionPair('Audience', { compact: true })),
  page(4, 'Before and after', beforeAfterPage()),
  page(5, 'Guided discovery', sectionPair('Guided discovery') + twoFigures(
    figure('discovery-routes.png', 'Guided routes for online systems, new listings, software families, and countries.', 'Guided routes use current directory data.', 'Pilihan terpandu memakai data direktori saat ini.'),
    figure('directory-filters.png', 'Search, reachability, software, country, order, and edition filters above directory results.', 'Detailed controls remain available below the guided routes.', 'Kendali lengkap tetap tersedia di bawah pilihan terpandu.')
  )),
  page(6, 'Personal dial list', sectionPair('Personal dial list and privacy') + figure('personal-dial-list.png', 'My dial list with one favorite and one recently connected system.', 'Favorites and successful connections stay in the current browser.', 'Favorit dan koneksi berhasil tetap berada di browser saat ini.', 'wide-figure') + figure('browser-storage.svg', 'Diagram showing which dial-list data stays in browser storage and which terminal data is not saved.', 'Browser storage keeps a small, replaceable record.', 'Penyimpanan browser hanya menyimpan catatan kecil yang dapat diganti.', 'diagram compact-diagram') + diagramTranslation('Stored: BBS ID, display name, favorite time, and successful-connection time.', 'Tersimpan: ID BBS, nama tampilan, waktu favorit, dan waktu koneksi berhasil. Tidak tersimpan: input, kata sandi, atau keluaran terminal.')),
  page(7, 'Safe connection', safeConnectionPage()),
  page(8, 'Terminal experience', sectionPair('Terminal experience') + figure('terminal-desktop.png', 'A live ANSI login screen from 20 For Beers BBS inside the browser terminal.', 'Live ANSI screen shown as received from 20 For Beers BBS at 20forbeers.com:1337. Screen content remains the property of its operator.', 'Layar ANSI aktif ditampilkan sebagaimana diterima dari 20 For Beers BBS di 20forbeers.com:1337. Konten layar tetap menjadi milik pengelolanya.', 'terminal-figure')),
  page(9, 'Accessibility and mobile', accessibilityPage()),
  page(10, 'Visual direction', visualDirectionPage()),
  page(11, 'How the parts work together', architecturePage()),
  page(12, 'Evidence', verificationPage()),
  page(13, 'Lessons and next steps', sectionPair('Lessons and next steps')),
  page(14, 'Credits and sources', creditsPage())
];

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="author" content="BBS/∞ project">
  <meta name="description" content="Bilingual hackathon case study for the BBS/∞ live bulletin board directory.">
  <title>BBS/∞: Bringing Live Bulletin Boards to the Browser</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..700&family=Inter:wght@400..700&display=swap" rel="stylesheet">
  <style>${styles()}</style>
</head>
<body>
<main class="document">
${pages.join('\n')}
</main>
</body>
</html>`;

writeFileSync(htmlPath, html, 'utf8');
console.log(`Wrote ${path.relative(root, htmlPath)}`);

if (!renderOnly) {
  const chrome = findChrome();
  const profile = path.join(process.env.TEMP || caseStudyDir, `bbs-case-study-pdf-${process.pid}`);
  const result = spawnSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    '--print-to-pdf-no-header',
    '--export-tagged-pdf',
    `--user-data-dir=${profile}`,
    `--print-to-pdf=${pdfPath}`,
    new URL(`file:///${htmlPath.replaceAll('\\', '/')}`).href
  ], { encoding: 'utf8', timeout: 120000 });
  if (result.status !== 0 || !existsSync(pdfPath)) {
    process.stderr.write(result.stderr || result.stdout || 'Chrome did not create the PDF.\n');
    process.exit(result.status || 1);
  }
  console.log(`Wrote ${path.relative(root, pdfPath)}`);
}

function parseContent(markdown) {
  const result = new Map();
  const chunks = markdown.split(/^## /m).slice(1);
  for (const chunk of chunks) {
    const newline = chunk.indexOf('\n');
    const title = chunk.slice(0, newline).trim();
    const body = chunk.slice(newline + 1);
    const english = body.match(/### English\s+([\s\S]*?)(?=### Bahasa Indonesia)/)?.[1]?.trim() || '';
    const indonesian = body.match(/### Bahasa Indonesia\s+([\s\S]*)$/)?.[1]?.trim() || '';
    result.set(title, { english, indonesian });
  }
  return result;
}

function renderBlocks(markdown) {
  return markdown.split(/\n\s*\n/).filter(Boolean).map((block) => {
    const lines = block.split('\n');
    if (lines.every((line) => line.startsWith('- '))) {
      return `<ul>${lines.map((line) => `<li>${inline(line.slice(2))}</li>`).join('')}</ul>`;
    }
    return `<p>${inline(lines.join(' '))}</p>`;
  }).join('');
}

function inline(text) {
  return escapeHtml(text)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function sectionPair(key, { compact = false } = {}) {
  const section = sections.get(key);
  if (!section) throw new Error(`Missing content section: ${key}`);
  const titles = {
    Overview: ['Project overview', 'Ringkasan proyek'],
    'What a BBS is': ['What is a BBS?', 'Apa itu BBS?'],
    Problem: ['The problem', 'Masalah yang dihadapi'],
    Audience: ['Who this serves', 'Siapa yang dilayani'],
    'Guided discovery': ['Guided discovery', 'Penelusuran terpandu'],
    'Personal dial list and privacy': ['Personal dial list and privacy', 'Daftar sambungan pribadi dan privasi'],
    'Terminal experience': ['A real terminal in the browser', 'Terminal nyata di dalam browser'],
    'Architecture in plain language': ['How the parts work together', 'Cara setiap bagian bekerja bersama'],
    'Lessons and next steps': ['Lessons and next steps', 'Pelajaran dan langkah berikutnya']
  }[key] || [key, key];
  return `<section class="section-pair ${compact ? 'compact' : ''}">
    <div class="language-block" lang="en"><div class="language-label">English</div><h2>${titles[0]}</h2>${renderBlocks(section.english)}</div>
    <div class="language-divider"></div>
    <div class="language-block" lang="id"><div class="language-label">Bahasa Indonesia</div><h2>${titles[1]}</h2>${renderBlocks(section.indonesian)}</div>
  </section>`;
}

function page(number, label, body) {
  return `<article class="page" data-page="${number}">
    <header class="page-header"><span>BBS/∞</span><span>${escapeHtml(label)}</span></header>
    <div class="page-main">${body}</div>
    <footer class="page-footer"><span>Bilingual hackathon case study</span><span>${String(number).padStart(2, '0')} / ${totalPages}</span></footer>
  </article>`;
}

function cover() {
  return `<div class="cover">
    <div class="cover-mark">BBS/∞</div>
    <div class="cover-rule"></div>
    <p class="cover-kicker">Hackathon case study · Studi kasus hackathon</p>
    <h1>Bringing live bulletin boards to the browser</h1>
    <h2 lang="id">Membawa bulletin board aktif ke dalam browser</h2>
    <p class="cover-summary" lang="en">A bilingual case study about discovery, accessibility, privacy, and authentic terminal access.</p>
    <p class="cover-summary" lang="id">Studi kasus dwibahasa tentang penelusuran, aksesibilitas, privasi, dan akses terminal autentik.</p>
    <div class="cover-facts">
      <div><strong>1,074</strong><span>listed systems<br>sistem terdaftar</span></div>
      <div><strong>80 × 25</strong><span>live terminal<br>terminal aktif</span></div>
      <div><strong>2026-11</strong><span>source edition<br>edisi sumber</span></div>
    </div>
    <p class="cover-date">Documentation edition · Edisi dokumentasi<br>18 December 2026 · 18 Desember 2026</p>
  </div>`;
}

function beforeAfterPage() {
  const rows = [
    ['Discovery', 'Search and basic filters', 'Guided routes built from real directory data', 'Penelusuran', 'Pencarian dan filter dasar', 'Pilihan terpandu dari data direktori nyata'],
    ['Reachability', 'Online-only checkbox', 'Online, offline, unchecked, or any status', 'Keterjangkauan', 'Kotak pilihan hanya online', 'Online, offline, belum diperiksa, atau semua'],
    ['Ordering', 'Publisher order only', 'Directory, name, update date, or online first', 'Urutan', 'Hanya urutan penerbit', 'Direktori, nama, tanggal, atau online lebih dulu'],
    ['Pagination', 'Previous and next', 'Numbered pages with first and last', 'Halaman', 'Sebelumnya dan berikutnya', 'Nomor halaman dengan awal dan akhir'],
    ['Return visits', 'No saved state', 'Favorites and successful connections in this browser', 'Kunjungan ulang', 'Tidak ada data tersimpan', 'Favorit dan koneksi berhasil di browser ini'],
    ['Terminal help', 'Instructions appeared after connection', 'Guidance, recovery, and mobile keys', 'Bantuan terminal', 'Petunjuk muncul setelah koneksi', 'Panduan, pemulihan, dan tombol seluler']
  ];
  return `<div class="language-label">English + Bahasa Indonesia</div><h1>Before and after <span>/ Sebelum dan sesudah</span></h1>
    <p class="lead">The change improves how people find, understand, and return to live systems. It does not claim measured user impact.</p>
    <p class="lead" lang="id">Perubahan ini memperbaiki cara orang menemukan, memahami, dan kembali ke sistem aktif. Bagian ini tidak mengklaim dampak pengguna yang belum diukur.</p>
    <table class="comparison"><thead><tr><th>Area</th><th>Before / Sebelum</th><th>After / Sesudah</th></tr></thead><tbody>${rows.map((r) => `<tr><th>${r[0]}<small>${r[3]}</small></th><td>${r[1]}<small>${r[4]}</small></td><td>${r[2]}<small>${r[5]}</small></td></tr>`).join('')}</tbody></table>
    ${figure('directory-filters.png', 'Current directory filters and first result rows.', 'The improved controls retain shareable URL state.', 'Kendali yang diperbarui mempertahankan status di URL yang dapat dibagikan.', 'wide-figure small-shot')}`;
}

function safeConnectionPage() {
  return `<div class="language-label">English</div><h1>A limited path to each BBS</h1>
    <p class="lead">The browser sends only a directory ID. The server finds the saved address, rejects private or reserved destinations, applies session limits, and then opens the connection.</p>
    <div class="language-label spaced">Bahasa Indonesia</div><h2>Jalur terbatas menuju setiap BBS</h2>
    <p class="lead" lang="id">Browser hanya mengirim pengenal direktori. Server mencari alamat yang tersimpan, menolak tujuan privat atau cadangan, menerapkan batas sesi, lalu membuka koneksi.</p>
    ${figure('secure-connection.svg', 'Diagram of the browser, BBS Infinity bridge, validation steps, and independent remote BBS.', 'The visitor cannot type an arbitrary destination into the bridge.', 'Pengunjung tidak dapat memasukkan tujuan sembarang ke jembatan koneksi.', 'diagram')}
    ${diagramTranslation('Browser sends a BBS ID. The bridge finds and checks the saved destination. The independent BBS remains under its own operator.', 'Browser mengirim ID BBS. Jembatan mencari dan memeriksa tujuan yang tersimpan. BBS mandiri tetap berada di bawah pengelolanya sendiri.')}
    <aside class="note"><strong>Important / Penting</strong><br>Telnet traffic between the bridge and a remote BBS is not encrypted. Do not reuse sensitive passwords.<br><span lang="id">Lalu lintas Telnet antara jembatan dan BBS jarak jauh tidak terenkripsi. Jangan gunakan kembali kata sandi penting.</span></aside>`;
}

function accessibilityPage() {
  const ratios = [['Navy / paper<br><small>Navy / kertas</small>', '11.71:1'], ['Blue / paper<br><small>Biru / kertas</small>', '6.90:1'], ['Navy / cyan<br><small>Navy / sian</small>', '5.92:1'], ['Muted / paper<br><small>Redup / kertas</small>', '7.13:1'], ['White / blue<br><small>Putih / biru</small>', '7.14:1']];
  return `<div class="language-label">English</div><h1>Designed for keyboards, touch, and readable contrast</h1>
    <p class="lead">Controls use large touch areas, status is not communicated by color alone, focus stays visible, and the mobile menu returns focus after Escape. The terminal enables xterm.js screen-reader mode.</p>
    <div class="language-label spaced">Bahasa Indonesia</div><h2>Dirancang untuk papan ketik, sentuhan, dan kontras yang mudah dibaca</h2>
    <p class="lead" lang="id">Kendali memiliki area sentuh besar, status tidak hanya disampaikan melalui warna, fokus tetap terlihat, dan menu seluler mengembalikan fokus setelah tombol Escape ditekan. Terminal mengaktifkan mode pembaca layar xterm.js.</p>
    <div class="mobile-evidence">${figure('directory-mobile.png', 'Mobile directory view with guided routes, filters, and stacked results.', 'Directory at a 390-pixel viewport.', 'Direktori pada viewport 390 piksel.', 'phone-shot')}${figure('terminal-mobile-controls.png', 'Mobile terminal with help, encoding controls, ANSI screen, and eight terminal keys.', 'Terminal controls on a phone-sized viewport.', 'Kendali terminal pada viewport seukuran ponsel.', 'phone-shot')}</div>
    <table class="ratio-table"><tbody>${ratios.map(([pair, value]) => `<tr><th>${pair}</th><td>${value}</td></tr>`).join('')}</tbody></table>
    <p class="fine-print">WCAG AA uses 4.5:1 for normal text. Physical-phone, Safari, Firefox, and assistive-technology testing remain open.<br><span lang="id">WCAG AA memakai rasio 4,5:1 untuk teks biasa. Pengujian pada ponsel fisik, Safari, Firefox, dan teknologi bantu masih belum dilakukan.</span></p>`;
}

function visualDirectionPage() {
  const section = sections.get('Visual direction');
  return `<div class="language-label">English</div><h1>Hybrid archive-terminal direction</h1>${renderBlocks(section.english)}
    <div class="palette" aria-label="Approved color palette">
      <div style="background:#1B365D;color:#FBFBFB"><strong>Deep navy</strong><span>#1B365D</span></div>
      <div style="background:#005A9C;color:#FBFBFB"><strong>Action blue</strong><span>#005A9C</span></div>
      <div style="background:#60C1E5;color:#1B365D"><strong>Signal cyan</strong><span>#60C1E5</span></div>
      <div style="background:#FBFBFB;color:#1B365D;border:1px solid #B9C6D5"><strong>Paper</strong><span>#FBFBFB</span></div>
    </div>
    <div class="language-label spaced">Bahasa Indonesia</div><h2>Arah gabungan arsip dan terminal</h2>${renderBlocks(section.indonesian)}`;
}

function architecturePage() {
  return `<div class="language-label">English</div><h1>How the parts work together</h1>
    <p class="lead">The web interface shows the directory and terminal controls. The backend is the controlled middle step: it finds the listed address and opens the Telnet connection because a browser cannot do that directly. A WebSocket is the browser channel that carries terminal data to and from this backend.</p>
    <div class="language-label spaced">Bahasa Indonesia</div><h2>Cara setiap bagian bekerja bersama</h2>
    <p class="lead" lang="id">Antarmuka web menampilkan direktori dan kendali terminal. Backend menjadi perantara yang dibatasi: backend mencari alamat terdaftar dan membuka koneksi Telnet karena browser tidak dapat melakukannya secara langsung. WebSocket adalah saluran browser yang membawa data terminal ke dan dari backend.</p>
    ${figure('user-journey.svg', 'Diagram of the visitor journey from directory discovery to an independent remote BBS.', 'The visitor finds a board, checks its details, and connects through the limited bridge. The remote BBS remains independent.', 'Pengunjung menemukan BBS, memeriksa rinciannya, lalu terhubung melalui jembatan yang dibatasi. BBS jarak jauh tetap mandiri.', 'diagram compact-diagram')}
    ${diagramTranslation('Journey: find a BBS, review its details, connect through the bridge, then use the independent remote system.', 'Alur: temukan BBS, periksa rinciannya, hubungkan melalui jembatan, lalu gunakan sistem jarak jauh yang mandiri.')}`;
}

function diagramTranslation(english, indonesian) {
  return `<p class="diagram-translation"><strong>Diagram summary / Ringkasan diagram:</strong> <span lang="en">${english}</span> <span lang="id">${indonesian}</span></p>`;
}

function verificationPage() {
  const section = sections.get('Verification');
  return `<div class="language-label">Verified evidence</div><h1>What the project can prove</h1>
    <div class="evidence-line"><div><strong>20</strong><span>setup/importer<br>persiapan/pengimpor</span></div><div><strong>68</strong><span>backend tests<br>pengujian backend</span></div><div><strong>41</strong><span>frontend tests<br>pengujian frontend</span></div><div><strong>129</strong><span>automated checks<br>pemeriksaan otomatis</span></div></div>
    <div class="language-block" lang="en">${renderBlocks(section.english)}</div>
    <div class="language-divider"></div>
    <div class="language-label">Bahasa Indonesia</div><div class="language-block" lang="id">${renderBlocks(section.indonesian)}</div>
    <aside class="evidence-source"><strong>Reproducible evidence / Bukti yang dapat diulang</strong><br><code>npm test</code>, <code>npm run check -w frontend</code>, and <code>npm run build -w frontend</code> were run on 18 December 2026. Results are recorded in <code>memory/progress.md</code>. Contrast uses the WCAG relative-luminance formula linked on page 14.<br><span lang="id">Perintah tersebut dijalankan pada 18 Desember 2026 dan hasilnya dicatat di <code>memory/progress.md</code>. Kontras dihitung dengan rumus luminansi relatif WCAG yang ditautkan pada halaman 14.</span></aside>
    <aside class="note"><strong>No hidden claims / Tidak ada klaim tersembunyi</strong><br>The repository has no usage analytics, conversion figures, testimonials, or user-study results. This case study reports implemented behavior and recorded verification only.<br><span lang="id">Repositori tidak memiliki analitik penggunaan, angka konversi, testimoni, atau hasil studi pengguna. Studi ini hanya melaporkan perilaku yang diterapkan dan verifikasi yang tercatat.</span></aside>`;
}

function creditsPage() {
  const section = sections.get('Credits and sources');
  return `<div class="language-label">English</div><h1>Credits and sources</h1>${renderBlocks(section.english)}
    <div class="language-divider"></div>
    <div class="language-label">Bahasa Indonesia</div><h2>Kredit dan sumber</h2>${renderBlocks(section.indonesian)}
    <div class="source-list"><h3>Research references / Referensi riset</h3>
      <p><a href="https://fonts.google.com/specimen/Fraunces">Fraunces</a> and <a href="https://fonts.google.com/specimen/Inter">Inter</a>, distributed through Google Fonts under the SIL Open Font License 1.1.</p>
      <p>Live ANSI evidence: 20 For Beers BBS, <code>20forbeers.com:1337</code>. Screen content remains the property of its operator.</p>
      <p><a href="https://www.telnetbbsguide.com/">The Telnet BBS Guide</a></p>
      <p><a href="https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html">WCAG 2.2: Target Size (Minimum)</a></p>
      <p><a href="https://xtermjs.org/docs/api/terminal/interfaces/iterminaloptions/">xterm.js terminal options</a></p>
      <p><a href="https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage">MDN: localStorage</a></p>
      <p><a href="https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion">MDN: prefers-reduced-motion</a></p>
    </div>
    <div class="glossary"><h3>Short glossary / Glosarium singkat</h3>
      <p><strong>BBS:</strong> independent terminal-based online service / layanan daring mandiri berbasis terminal.</p>
      <p><strong>Telnet:</strong> older, unencrypted text connection / koneksi teks lama yang tidak terenkripsi.</p>
      <p><strong>WebSocket:</strong> live browser-to-server channel / saluran langsung antara browser dan server.</p>
      <p><strong>CP437, UTF-8, VGA:</strong> character and display formats / format karakter dan tampilan.</p>
      <p><strong>LLM, SSH:</strong> planned generator and secure-shell technologies, not current live-directory features / teknologi generator dan secure shell yang direncanakan, bukan fitur direktori aktif saat ini.</p>
    </div>
    <p class="closing">BBS/∞ keeps the directory readable, the bridge limited, and the remote BBS in control.</p>
    <p class="closing" lang="id">BBS/∞ menjaga direktori tetap mudah dibaca, membatasi jembatan koneksi, dan membiarkan BBS jarak jauh tetap memegang kendali.</p>`;
}

function figure(src, alt, captionEn, captionId, className = '') {
  return `<figure class="${className}"><img src="assets/${src}" alt="${escapeHtml(alt)}"><figcaption><span lang="en">${captionEn}</span><span lang="id">${captionId}</span></figcaption></figure>`;
}

function twoFigures(first, second) {
  return `<div class="two-figures">${first}${second}</div>`;
}

function findChrome() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  const found = candidates.find(existsSync);
  if (!found) throw new Error('Chrome or Edge is required to render the case-study PDF.');
  return found;
}

function styles() {
  return `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #dbe4ec; color: #1B365D; font-family: Inter, Arial, sans-serif; }
body { font-size: 10.2pt; line-height: 1.48; }
a { color: #005A9C; text-decoration-thickness: 1px; text-underline-offset: 2px; }
.document { margin: 0; padding: 0; }
.page { position: relative; width: 210mm; margin: 8mm auto; padding: 16mm 17mm 15mm; background: #FBFBFB; break-after: page; page-break-after: always; }
.page:last-child { break-after: auto; page-break-after: auto; }
.page-header, .page-footer { position: absolute; left: 17mm; right: 17mm; display: flex; justify-content: space-between; align-items: center; color: #405777; font-size: 8.5pt; }
.page-header { top: 7mm; padding-bottom: 2.5mm; border-bottom: 0.4mm solid #1B365D; font-weight: 700; }
.page-footer { bottom: 6mm; padding-top: 2mm; border-top: 0.25mm solid #B9C6D5; }
.page-main { min-height: 257mm; }
h1, h2, h3 { margin: 0; color: #1B365D; font-family: Fraunces, Georgia, serif; line-height: 1.08; }
h1 { margin-bottom: 4mm; font-size: 27pt; font-weight: 600; }
h1 span { color: #405777; font-size: 16pt; }
h2 { margin-bottom: 2.5mm; font-size: 18pt; font-weight: 600; }
h3 { margin-bottom: 2mm; font-size: 12pt; }
p { margin: 0 0 2.5mm; }
ul { margin: 1mm 0 3mm; padding-left: 5mm; }
li { margin-bottom: 1mm; }
code { font-family: Consolas, monospace; font-size: 0.9em; color: #1B365D; }
.language-label { margin-bottom: 1.5mm; color: #005A9C; font-size: 8.5pt; font-weight: 700; text-transform: uppercase; }
.language-label.spaced { margin-top: 5mm; }
.language-divider { width: 28mm; margin: 4mm 0; border-top: 0.6mm solid #60C1E5; }
.language-block p { max-width: 170mm; }
.section-pair.compact { margin-top: 5mm; padding-top: 4mm; border-top: 0.3mm solid #B9C6D5; }
.section-pair.compact .language-divider { margin: 2.5mm 0; }
.section-pair.compact p { margin-bottom: 1.5mm; }
.lead { max-width: 172mm; font-size: 11pt; }
.cover { display: flex; min-height: 250mm; flex-direction: column; justify-content: center; }
.cover-mark { font-family: Fraunces, Georgia, serif; font-size: 32pt; font-weight: 700; }
.cover-rule { width: 100%; margin: 6mm 0 18mm; border-top: 1.2mm solid #1B365D; }
.cover-kicker { color: #005A9C; font-size: 9pt; font-weight: 700; }
.cover h1 { max-width: 170mm; margin-top: 4mm; font-size: 42pt; }
.cover h2 { max-width: 160mm; margin-top: 2mm; color: #005A9C; font-size: 25pt; }
.cover-summary { max-width: 135mm; margin-top: 5mm; font-size: 12pt; }
.cover-facts { display: flex; gap: 14mm; margin-top: 14mm; padding: 6mm 0; border-top: 0.4mm solid #B9C6D5; border-bottom: 0.4mm solid #B9C6D5; }
.cover-facts div { display: flex; align-items: baseline; gap: 3mm; }
.cover-facts strong { font-family: Fraunces, Georgia, serif; font-size: 22pt; }
.cover-facts span { color: #405777; font-size: 8pt; }
.cover-date { margin-top: 12mm; color: #405777; font-size: 8.5pt; }
figure { margin: 4mm 0 0; break-inside: avoid; }
figure img { display: block; width: 100%; max-height: 102mm; object-fit: contain; object-position: top center; border: 0.25mm solid #B9C6D5; }
figcaption { display: grid; gap: 0.5mm; margin-top: 1.5mm; color: #405777; font-size: 8.5pt; }
figcaption span[lang="id"] { font-style: italic; }
.two-figures { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin-top: 3mm; }
.two-figures figure img { max-height: 74mm; }
.wide-figure img { max-height: 47mm; }
.small-shot img { max-height: 67mm; object-fit: cover; object-position: top; }
.diagram img { max-height: 112mm; border: 0; }
.compact-diagram img { max-height: 57mm; }
.terminal-figure img { max-height: 117mm; background: #07111F; }
.comparison { width: 100%; margin-top: 5mm; border-collapse: collapse; font-size: 8.3pt; }
.comparison th, .comparison td { padding: 2.2mm; border-bottom: 0.25mm solid #B9C6D5; text-align: left; vertical-align: top; }
.comparison thead th { background: #1B365D; color: #FBFBFB; }
.comparison tbody th { width: 22%; color: #005A9C; }
.comparison small { display: block; margin-top: 0.8mm; color: #405777; font-size: 8.5pt; }
.comparison thead small { color: inherit; }
.note { margin-top: 4mm; padding: 3.5mm 4mm; background: #60C1E5; color: #1B365D; font-size: 8.5pt; }
.mobile-evidence { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; margin-top: 3mm; }
.mobile-evidence figure { margin: 0; text-align: center; }
.phone-shot img { height: 104mm; object-fit: contain; border: 0; }
.ratio-table { float: right; width: 68mm; margin-top: 3mm; border-collapse: collapse; font-size: 8pt; }
.ratio-table th, .ratio-table td { padding: 1.2mm 2mm; border-bottom: 0.25mm solid #B9C6D5; text-align: left; }
.ratio-table td { font-weight: 700; }
.fine-print { margin-top: 4mm; color: #405777; font-size: 8.5pt; }
.palette { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2mm; margin: 5mm 0; }
.palette div { display: flex; min-height: 27mm; flex-direction: column; justify-content: flex-end; padding: 3mm; }
.palette strong { font-size: 9pt; }
.palette span { font-family: Consolas, monospace; font-size: 8.5pt; }
.evidence-line { display: grid; grid-template-columns: repeat(4, 1fr); margin: 5mm 0; border-top: 0.5mm solid #1B365D; border-bottom: 0.5mm solid #1B365D; }
.evidence-line div { padding: 4mm 2mm; border-right: 0.25mm solid #B9C6D5; }
.evidence-line div:last-child { border-right: 0; }
.evidence-line strong { display: block; font-family: Fraunces, Georgia, serif; font-size: 22pt; }
.evidence-line span { color: #405777; font-size: 8.5pt; }
.source-list { margin-top: 3mm; padding: 3mm; background: #EDF4F8; font-size: 8.5pt; }
.source-list p { margin-bottom: 0.8mm; }
.page[data-page="14"] { font-size: 9pt; line-height: 1.35; }
.page[data-page="14"] .language-divider { margin: 2.5mm 0; }
.page[data-page="14"] .closing { margin-top: 3mm; }
.diagram-translation { margin-top: 1.5mm; padding: 2mm 3mm; background: #EDF4F8; font-size: 8.5pt; }
.evidence-source { margin-top: 3mm; padding: 3mm 4mm; border: 0.25mm solid #B9C6D5; font-size: 8.5pt; }
.glossary { margin-top: 3mm; padding-top: 2mm; border-top: 0.25mm solid #B9C6D5; font-size: 8.5pt; }
.glossary p { margin-bottom: 0.8mm; }
.ratio-table small { font-size: 8pt; font-weight: 400; }
.closing { max-width: 155mm; margin-top: 6mm; font-family: Fraunces, Georgia, serif; font-size: 14pt; }
@media print {
  html, body { background: #FBFBFB; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .page { height: 297mm; margin: 0; overflow: hidden; box-shadow: none; }
  .page-main { height: 257mm; min-height: 0; overflow: hidden; }
}
@media screen {
  .document { padding: 12px 0; }
  .page { width: min(210mm, calc(100vw - 24px)); min-height: 297mm; margin: 12px auto; box-shadow: 0 2mm 8mm rgba(27, 54, 93, 0.18); }
  .page-main { min-height: 0; }
  @media (max-width: 720px) {
    .page { padding: 44px 20px 42px; }
    .page-header, .page-footer { left: 20px; right: 20px; }
    .two-figures, .mobile-evidence { grid-template-columns: 1fr; }
    .cover h1 { font-size: 32pt; }
    .cover-facts { flex-direction: column; gap: 4mm; }
  }
}
`;
}
