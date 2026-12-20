# BBS/∞ Hackathon Case Study

## Overview

### English

BBS/∞ brings publicly listed bulletin board systems into a web directory. “Live directory” means the entries point to real independent systems, although an individual listing may be online, offline, or not yet checked. The home page contains 1,074 systems from the November 2026 edition of The BBS Corner Telnet BBS Guide. Visitors can search the directory, follow guided routes, save a personal dial list, and open a real remote BBS in an 80 by 25 browser terminal.

The live directory is the current focus. A separate Demo page contains three prebuilt fictional worlds. New demo worlds use an offline template generator because no LLM provider has been configured.

### Bahasa Indonesia

BBS/∞ menghadirkan bulletin board system yang terdaftar secara publik ke dalam direktori web. Istilah “direktori aktif” berarti entri mengarah ke sistem mandiri yang nyata, walaupun sebuah entri dapat sedang online, offline, atau belum diperiksa. Halaman utama memuat 1.074 sistem dari The BBS Corner Telnet BBS Guide edisi November 2026. Pengunjung dapat mencari di dalam direktori, mengikuti pilihan penelusuran terpandu, menyimpan daftar sambungan pribadi, lalu membuka BBS jarak jauh yang sebenarnya melalui terminal browser berukuran 80 kali 25.

Direktori BBS aktif menjadi fokus saat ini. Halaman Demo yang terpisah memuat tiga dunia fiksi siap pakai. Dunia demo baru dibuat dengan generator templat luring karena penyedia LLM belum dikonfigurasi.

## What a BBS is

### English

A bulletin board system, or BBS, is a computer service that people connect to through a terminal. Depending on the system, visitors may read messages, exchange files, play text games, or talk with other users. Each BBS is independently operated and sets its own registration rules, content, and hours of availability.

Many systems in this directory use telnet, a text-based network protocol. A browser cannot connect directly to a telnet server, so BBS/∞ relays the terminal session through its backend.

### Bahasa Indonesia

Bulletin board system, atau BBS, adalah layanan komputer yang diakses melalui terminal. Bergantung pada sistemnya, pengunjung dapat membaca pesan, bertukar berkas, memainkan permainan berbasis teks, atau berbincang dengan pengguna lain. Setiap BBS dikelola secara mandiri serta memiliki aturan pendaftaran, konten, dan waktu ketersediaannya sendiri.

Banyak sistem dalam direktori ini menggunakan telnet, yaitu protokol jaringan berbasis teks. Browser tidak dapat terhubung langsung ke server telnet, sehingga BBS/∞ meneruskan sesi terminal melalui backend.

## Problem

### English

The original live directory worked, but it assumed that visitors already understood BBS software, connection addresses, and terminal controls. Its filters centered on reachability, return visits had no continuity, and phone users had little help with keys that are uncommon on mobile keyboards.

The design task was to make the directory understandable to newcomers without hiding the details that experienced BBS users need. The connection path also had to preserve a strict boundary: a browser may choose a listed system, but it may not provide an arbitrary host or port.

### Bahasa Indonesia

Direktori BBS aktif versi awal sudah berfungsi, tetapi menganggap pengunjung memahami perangkat lunak BBS, alamat koneksi, dan kendali terminal. Filternya berpusat pada status keterjangkauan, kunjungan berikutnya tidak memiliki kesinambungan, dan pengguna ponsel hanya mendapat sedikit bantuan untuk tombol yang jarang tersedia pada papan ketik seluler.

Tugas desainnya adalah membuat direktori mudah dipahami oleh pendatang baru tanpa menyembunyikan rincian yang dibutuhkan pengguna BBS berpengalaman. Jalur koneksi juga harus mempertahankan batas yang ketat: browser boleh memilih sistem yang terdaftar, tetapi tidak boleh mengirim host atau port sembarang.

## Audience

### English

The approved design direction names four audiences: newcomers, casual web users, BBS enthusiasts, and hackathon judges. Plain-language discovery comes first. Technical addresses, character encoding, backspace behavior, and external-client details remain available when they are useful.

### Bahasa Indonesia

Arahan desain yang disetujui menyebut empat kelompok pengguna: pendatang baru, pengguna web umum, penggemar BBS, dan juri hackathon. Penelusuran dengan bahasa yang mudah dipahami ditempatkan lebih dulu. Alamat teknis, pilihan pengodean karakter, perilaku tombol Backspace, dan informasi untuk klien eksternal tetap tersedia saat dibutuhkan.

## Before and after

### English

Before this phase, visitors could browse the directory, filter by online status, open a detail page, and connect through the browser terminal. Discovery still depended on prior BBS knowledge, and the site did not remember favorites or successful connections.

After this phase, the directory keeps its existing search and category filters while adding guided routes based on real directory data, filters for online, offline, and unchecked reachability, deterministic sorting, and numbered pages. Filter and sort choices stay in the URL, so a result view can be bookmarked or shared. A browser-local dial list gives return visits a starting point. The terminal adds recovery when initialization fails, screen-reader mode, privacy guidance, and mobile key controls.

This is a change in product behavior, not a claim about user outcomes. The repository contains no usage analytics, conversion figures, or user-study results.

### Bahasa Indonesia

Sebelum tahap ini, pengunjung dapat menelusuri direktori, menyaring sistem yang sedang online, membuka halaman rincian, dan terhubung melalui terminal browser. Penelusuran masih bergantung pada pengetahuan tentang BBS, sedangkan situs belum mengingat sistem favorit atau koneksi yang berhasil.

Setelah tahap ini, direktori mempertahankan pencarian dan filter kategori yang sudah ada, lalu menambahkan pilihan penelusuran berdasarkan data direktori nyata, filter untuk status online, offline, dan belum diperiksa, pengurutan yang konsisten, serta halaman bernomor. Pilihan filter dan urutan disimpan di URL sehingga tampilan hasil dapat ditandai atau dibagikan. Daftar sambungan yang tersimpan di browser memberi titik awal saat pengguna kembali. Terminal juga menambahkan pemulihan saat proses awal gagal, mode pembaca layar, panduan privasi, dan tombol khusus untuk ponsel.

Bagian ini menjelaskan perubahan perilaku produk, bukan dampak terhadap pengguna. Repositori tidak memuat analitik penggunaan, angka konversi, atau hasil studi pengguna.

## Guided discovery

### English

The directory begins with a small set of routes such as systems that answered the latest reachability check, systems marked new by the directory publisher, leading software families, and countries represented in the source data. These links are generated from current facets rather than invented measures of popularity or quality.

Visitors can continue with the full directory controls. Search, filters, sorting, and pagination use ordinary links and form submissions. The URL records the selected view.

### Bahasa Indonesia

Direktori diawali dengan beberapa pilihan, seperti sistem yang menjawab pemeriksaan keterjangkauan terbaru, sistem yang ditandai baru oleh penerbit direktori, keluarga perangkat lunak dengan jumlah entri terbanyak, dan negara yang muncul dalam data sumber. Tautan ini dibuat dari kelompok data yang tersedia, bukan dari ukuran popularitas atau kualitas yang dibuat-buat.

Pengunjung dapat melanjutkan dengan kendali direktori lengkap. Pencarian, filter, pengurutan, dan perpindahan halaman memakai tautan serta formulir biasa. URL mencatat tampilan yang dipilih.

## Personal dial list and privacy

### English

Visitors can mark a BBS as a favorite. A successful browser connection also adds that system to recent history. Here, “successful connection” means the bridge reached the remote BBS and opened the terminal; it does not mean the visitor completed registration or login. Together, favorites and recent connections form “My dial list.” Visitors can remove a favorite or clear recent history.

This information stays in the current browser. The saved record contains only the BBS identifier, display name, and timestamps for favorite and successful-connection activity. BBS/∞ does not store terminal input, credentials, or terminal output in the dial list. Private browsing or blocked browser storage may prevent the list from persisting.

### Bahasa Indonesia

Pengunjung dapat menandai sebuah BBS sebagai favorit. Koneksi browser yang berhasil juga menambahkan sistem tersebut ke riwayat terbaru. “Koneksi berhasil” berarti jembatan koneksi berhasil mencapai BBS jarak jauh dan membuka terminal; istilah ini tidak berarti pengunjung telah menyelesaikan pendaftaran atau login. Favorit dan koneksi terbaru membentuk “Daftar sambungan saya.” Pengunjung dapat menghapus favorit atau membersihkan riwayat koneksi terbaru.

Informasi ini hanya tersimpan di browser yang sedang digunakan. Data yang disimpan terbatas pada pengenal BBS, nama tampilan, serta waktu saat sistem ditandai sebagai favorit atau berhasil dihubungi. BBS/∞ tidak menyimpan masukan terminal, kredensial, atau keluaran terminal di dalam daftar sambungan. Mode penjelajahan privat atau penyimpanan browser yang diblokir dapat membuat daftar ini tidak tersimpan secara permanen.

## Safe connection

### English

The browser sends only a directory identifier when it asks to connect. The backend looks up the corresponding host and port from the imported directory. It resolves the hostname itself, rejects private, loopback, link-local, carrier-grade NAT, and reserved address ranges, then connects to the public address that passed the check.

The WebSocket endpoint checks the request origin. Session controls limit connection attempts, concurrent sessions, idle time, total session duration, and frame size. The current defaults allow three sessions per IP address, 100 sessions in total, and 10 attempts per minute per IP address. A session times out after 15 minutes without keyboard input and ends after two hours at most.

These controls reduce the chance that the bridge can be used as an open relay or to reach private network services. They do not control the content or registration process of an independent BBS.

### Bahasa Indonesia

Saat meminta koneksi, browser hanya mengirim pengenal dari direktori. Backend mencari host dan port yang sesuai dari direktori hasil impor. Backend melakukan pencarian alamat jaringan, menolak alamat privat, loopback, link-local, carrier-grade NAT, dan rentang alamat yang dicadangkan, lalu terhubung ke alamat publik yang lolos pemeriksaan.

Endpoint WebSocket memeriksa asal permintaan. Pembatasan sesi mengatur jumlah percobaan koneksi, sesi bersamaan, waktu tanpa aktivitas, durasi keseluruhan sesi, dan ukuran data per kiriman. Nilai bawaan saat ini mengizinkan tiga sesi per alamat IP, 100 sesi secara keseluruhan, dan 10 percobaan per menit untuk setiap alamat IP. Sesi berakhir setelah 15 menit tanpa masukan papan ketik dan dibatasi paling lama dua jam.

Pengendalian ini mengurangi kemungkinan jembatan koneksi dipakai sebagai perantara terbuka atau untuk menjangkau layanan jaringan privat. BBS/∞ tetap tidak mengendalikan konten atau proses pendaftaran pada BBS mandiri.

## Terminal experience

### English

The connected view uses xterm.js in a fixed 80 by 25 terminal with a VGA color palette and the PxPlus IBM VGA 8x16 font. CP437 is the default character set for DOS-era boards, while UTF-8 remains available. Visitors can choose whether Backspace sends Ctrl-H or DEL.

A status message reports loading, connecting, connected, and closed states. If terminal controls fail to load, the page explains the problem and offers a retry. The help panel states that the destination is an independent public BBS and that BBS/∞ does not save what the visitor types or what the remote system sends.

### Bahasa Indonesia

Tampilan koneksi memakai xterm.js dalam terminal tetap berukuran 80 kali 25 dengan palet warna VGA dan font PxPlus IBM VGA 8x16. CP437 menjadi set karakter bawaan untuk BBS era DOS, sedangkan UTF-8 tetap tersedia. Pengunjung dapat memilih apakah tombol Backspace mengirim Ctrl-H atau DEL.

Pesan status menjelaskan kondisi saat kendali dimuat, koneksi dimulai, koneksi berhasil, dan sesi ditutup. Jika kendali terminal gagal dimuat, halaman menjelaskan masalahnya dan menyediakan tombol untuk mencoba kembali. Panel bantuan menjelaskan bahwa tujuan koneksi adalah BBS publik yang dikelola secara mandiri dan BBS/∞ tidak menyimpan apa yang diketik pengunjung maupun data yang dikirim sistem jarak jauh.

## Accessibility and mobile

### English

Primary buttons and form controls use a minimum height of 44 CSS pixels. The terminal enables xterm.js screen-reader mode and requests a minimum contrast ratio of 4.5. Status changes use live regions, form controls have labels, current pages are identified, and external links announce when they open a new tab.

Keyboard users can press Ctrl+] to move focus out of the terminal and back to the connection control. Phone layouts provide Escape, Tab, Enter, Backspace, and arrow keys below the terminal. The terminal font size adjusts to the available width, while the frame can scroll horizontally if the full character grid does not fit.

Automated and headless-browser checks do not replace testing in assistive technology or on a physical phone. Those checks remain future work.

### Bahasa Indonesia

Tombol utama dan kendali formulir memiliki tinggi minimum 44 piksel CSS. Terminal mengaktifkan mode pembaca layar dari xterm.js dan menetapkan rasio kontras minimum 4,5. Perubahan status disampaikan melalui live region, setiap kendali formulir memiliki label, halaman aktif diberi penanda, dan tautan eksternal memberitahukan jika dibuka di tab baru.

Pengguna papan ketik dapat menekan Ctrl+] untuk memindahkan fokus keluar dari terminal dan kembali ke kendali koneksi. Tata letak ponsel menyediakan tombol Escape, Tab, Enter, Backspace, dan panah di bawah terminal. Ukuran font terminal menyesuaikan lebar yang tersedia, sementara bingkai dapat digulir secara horizontal jika seluruh kisi karakter tidak muat.

Pemeriksaan otomatis dan browser tanpa tampilan tidak menggantikan pengujian dengan teknologi bantu atau ponsel fisik. Pengujian tersebut masih menjadi pekerjaan berikutnya.

## Visual direction

### English

The approved visual direction is a hybrid of an archive and a terminal. The directory uses light editorial surfaces for sustained reading, with flat panels, strong rules, compact rows, and one clear action at each decision point. The live terminal keeps its dark VGA presentation.

The palette uses paper white, deep navy, action blue, and signal cyan. Fraunces is reserved for editorial headings, Inter handles controls and dense directory text, and the IBM VGA font appears only where terminal alignment matters. The dialing ledger is the recurring visual structure: each row organizes a real system by name, reachability, location, software, and next action.

Motion is limited to functional state changes, menu transitions, and focus. The design direction excludes decorative gradients, glass effects, background grids, glows, and simulated terminal windows.

### Bahasa Indonesia

Arahan visual yang disetujui menggabungkan karakter arsip dan terminal. Direktori memakai permukaan editorial terang agar nyaman dibaca dalam waktu lama, dengan panel datar, garis pembatas tegas, baris ringkas, dan satu tindakan utama pada setiap titik keputusan. Terminal aktif mempertahankan tampilan VGA yang gelap.

Palet warna terdiri dari putih kertas, biru navy tua, biru untuk tindakan, dan sian sebagai penanda. Fraunces digunakan untuk judul editorial, Inter untuk kendali dan teks direktori yang padat, sedangkan font IBM VGA hanya muncul ketika perataan terminal dibutuhkan. Buku sambungan menjadi struktur visual yang berulang: setiap baris menyusun sistem nyata berdasarkan nama, keterjangkauan, lokasi, perangkat lunak, dan tindakan berikutnya.

Gerakan dibatasi untuk perubahan status yang fungsional, transisi menu, dan fokus. Arahan desain tidak memakai gradien dekoratif, efek kaca, pola kisi latar, cahaya neon, atau jendela terminal tiruan.

## Architecture in plain language

### English

The SvelteKit frontend displays the directory and terminal controls. Fastify serves directory data and opens the server-side telnet connection. The browser and backend exchange terminal bytes through a WebSocket because browsers cannot open telnet connections directly.

The code separates product rules from delivery details. Directory search and terminal-session rules sit apart from Fastify routes, network sockets, file storage, and Svelte components. Frontend formatting, discovery links, terminal state, and dial-list rules are deterministic local code. Browser storage sits behind a small boundary, so another storage method can replace it later without changing the dial-list rules.

The BBS list importer reads the two approved source files and writes a validated JSON directory. Descriptions are treated as plain text. Embedded SSH passwords, email fields, and dial-up fields from the source are not kept.

### Bahasa Indonesia

Frontend SvelteKit menampilkan direktori dan kendali terminal. Fastify menyajikan data direktori serta membuka koneksi telnet dari sisi server. Browser dan backend bertukar data terminal melalui WebSocket karena browser tidak dapat membuka koneksi telnet secara langsung.

Kode memisahkan aturan produk dari cara penyampaiannya. Aturan pencarian direktori dan sesi terminal ditempatkan terpisah dari rute Fastify, soket jaringan, penyimpanan berkas, dan komponen Svelte. Pemformatan, tautan penelusuran, status terminal, dan aturan daftar sambungan di frontend dijalankan secara lokal dengan hasil yang konsisten. Penyimpanan browser berada di balik batas kecil sehingga metode penyimpanan lain dapat menggantikannya kelak tanpa mengubah aturan daftar sambungan.

Pengimpor daftar BBS membaca dua berkas sumber yang disetujui dan menghasilkan direktori JSON yang telah divalidasi. Deskripsi diperlakukan sebagai teks biasa. Kata sandi SSH yang tertanam, kolom surel, dan informasi sambungan dial-up dari sumber tidak disimpan.

## Verification

### English

The recorded acceptance pass reports that the full test command succeeded: setup and importer checks, 68 backend tests, and 41 frontend tests. Svelte checks completed with no errors or warnings, and the production frontend build succeeded. Manual architecture searches found no forbidden outward imports in either domain layer.

A headless Chrome pass covered desktop and a 390-pixel viewport. It found no page overflow and verified the mobile menu, keyboard focus return, sorting and discovery URLs, favorite persistence, and detail guidance. An isolated live test reached 20 For Beers BBS, enabled the mobile terminal keys, and recorded the successful connection in recent history.

The recorded contrast checks are 11.71:1 for navy on paper, 6.90:1 for action blue on paper, 5.92:1 for navy on cyan, 7.13:1 for muted text on paper, and 7.14:1 for white on action blue.

Safari, Firefox, a physical phone with its software keyboard open, a complete remote-BBS registration flow, and production hosting have not been verified.

### Bahasa Indonesia

Catatan penerimaan menyatakan bahwa seluruh perintah pengujian berhasil: pemeriksaan persiapan dan pengimpor, 68 pengujian backend, serta 41 pengujian frontend. Pemeriksaan Svelte selesai tanpa galat atau peringatan, dan proses build frontend untuk produksi berhasil. Pencarian arsitektur secara manual tidak menemukan impor keluar yang dilarang pada kedua lapisan domain.

Pengujian Chrome tanpa tampilan mencakup desktop dan viewport selebar 390 piksel. Pengujian tersebut tidak menemukan luapan halaman serta memeriksa menu seluler, pengembalian fokus papan ketik, URL pengurutan dan penelusuran, penyimpanan favorit, dan panduan pada halaman rincian. Pengujian langsung dalam lingkungan terisolasi berhasil mencapai 20 For Beers BBS, mengaktifkan tombol terminal seluler, dan mencatat koneksi yang berhasil ke dalam riwayat terbaru.

Rasio kontras yang tercatat adalah 11,71:1 untuk navy di atas putih kertas, 6,90:1 untuk biru tindakan di atas putih kertas, 5,92:1 untuk navy di atas sian, 7,13:1 untuk teks redup di atas putih kertas, dan 7,14:1 untuk putih di atas biru tindakan.

Perilaku di Safari dan Firefox, ponsel fisik dengan papan ketik perangkat lunak terbuka, alur pendaftaran lengkap pada BBS jarak jauh, serta hosting produksi belum diverifikasi.

## Lessons and next steps

### English

The design aims to make the directory easier to approach by starting discovery with familiar choices instead of protocol details. Real facets provide useful routes without inventing ratings, popularity, or recommendations. Keeping the personal dial list in the browser adds continuity without introducing accounts or moving terminal activity into application storage.

The connection boundary was more important than convenience. Accepting only a directory identifier kept host selection on the server and preserved the existing network safeguards. Mobile terminal controls also had to complement the real terminal rather than replace it.

Next steps recorded in the repository are a manual Safari and Firefox pass, testing on a physical phone, choosing hosting for the long-running WebSocket backend, adding SSH behind the existing terminal connection boundary, and refreshing the directory when a new approved source edition is available. A production persistence adapter and the LLM provider remain undecided.

### Bahasa Indonesia

Desain ini bertujuan membuat direktori lebih mudah didekati dengan memulai penelusuran dari pilihan yang akrab, bukan rincian protokol. Kelompok data yang nyata menghasilkan jalur penelusuran yang berguna tanpa membuat peringkat, popularitas, atau rekomendasi. Menyimpan daftar sambungan di browser memberi kesinambungan tanpa menambahkan akun atau memindahkan aktivitas terminal ke penyimpanan aplikasi.

Batas koneksi lebih penting daripada kemudahan sesaat. Dengan hanya menerima pengenal direktori, pemilihan host tetap berada di server dan perlindungan jaringan yang ada tetap terjaga. Kendali terminal untuk ponsel juga dirancang sebagai pelengkap terminal sebenarnya, bukan pengganti.

Langkah berikutnya yang tercatat di repositori adalah pengujian manual di Safari dan Firefox, pengujian pada ponsel fisik, pemilihan hosting untuk backend WebSocket yang berjalan terus-menerus, penambahan SSH di balik batas koneksi terminal yang sama, dan pembaruan direktori ketika edisi sumber baru yang disetujui tersedia. Adaptor penyimpanan produksi dan penyedia LLM masih belum diputuskan.

## Credits and sources

### English

- BBS listings: [The BBS Corner Telnet BBS Guide](https://www.telnetbbsguide.com/), November 2026 edition. The importer uses `full_Nov_26.txt` and `syncterm.lst` from the read-only `bulletin-board-system/` source folder.
- Terminal font: PxPlus IBM VGA 8x16 from [The Ultimate Oldschool PC Font Pack](https://int10h.org/oldschool-pc-fonts/) by VileR, licensed under CC BY-SA 4.0. The repository includes the license text and uses the font file without modification.
- Terminal library: [`@xterm/xterm`](https://www.npmjs.com/package/@xterm/xterm) version 6.
- Repository facts and decisions: `README.md`, `DESIGN.md`, `AGENTS.md`, `memory/decisions.md` (ADR-010 through ADR-015), and `memory/progress.md`.
- Implementation references: `scripts/import-bbs-list.mjs`, `backend/src/application/terminal-sessions.js`, `backend/src/adapters/net/resolve-public-address.js`, `backend/src/adapters/ws/terminal-route.js`, and the components and domain modules under `frontend/src/lib/`.

### Bahasa Indonesia

- Daftar BBS: [The BBS Corner Telnet BBS Guide](https://www.telnetbbsguide.com/), edisi November 2026. Pengimpor memakai `full_Nov_26.txt` dan `syncterm.lst` dari folder sumber hanya-baca `bulletin-board-system/`.
- Font terminal: PxPlus IBM VGA 8x16 dari [The Ultimate Oldschool PC Font Pack](https://int10h.org/oldschool-pc-fonts/) karya VileR, berlisensi CC BY-SA 4.0. Repositori menyertakan teks lisensi dan memakai berkas font tanpa perubahan.
- Pustaka terminal: [`@xterm/xterm`](https://www.npmjs.com/package/@xterm/xterm) versi 6.
- Fakta dan keputusan repositori: `README.md`, `DESIGN.md`, `AGENTS.md`, `memory/decisions.md` (ADR-010 hingga ADR-015), dan `memory/progress.md`.
- Rujukan implementasi: `scripts/import-bbs-list.mjs`, `backend/src/application/terminal-sessions.js`, `backend/src/adapters/net/resolve-public-address.js`, `backend/src/adapters/ws/terminal-route.js`, serta komponen dan modul domain di dalam `frontend/src/lib/`.
